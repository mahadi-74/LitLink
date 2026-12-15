import React, { useState, useEffect, useRef } from 'react';
import { db } from '../lib/firebase';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  setDoc,
  doc,
} from 'firebase/firestore';
import { ArrowLeft, MessageSquare, Send, User as UserIcon } from 'lucide-react';

interface MessagesProps {
  user: any;
  targetUserUid?: string | null;
  targetUserName?: string | null;
  onLoginClick?: () => void;
}

export default function Messages({ user, targetUserUid, targetUserName, onLoginClick }: MessagesProps) {
  const [chats, setChats] = useState<any[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user && targetUserUid && targetUserUid !== user.uid) {
      const chatId = [user.uid, targetUserUid].sort().join('_');
      setActiveChatId(chatId);

      const chatRef = doc(db, 'chats', chatId);
      setDoc(
        chatRef,
        {
          participants: [user.uid, targetUserUid],
          participantNames: {
            [user.uid]: user.displayName || 'Community Member',
            [targetUserUid]: targetUserName || 'Neighbor',
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(console.error);
    }
  }, [user, targetUserUid, targetUserName]);

  useEffect(() => {
    if (!user || !db) {
      setChatsLoading(false);
      return;
    }

    setChatsLoading(true);
    const q = query(collection(db, 'chats'), where('participants', 'array-contains', user.uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const chatList = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        chatList.sort((a: any, b: any) => {
          const timeA = a.updatedAt?.toMillis?.() || 0;
          const timeB = b.updatedAt?.toMillis?.() || 0;
          return timeB - timeA;
        });
        setChats(chatList);
        setChatsLoading(false);
      },
      (err) => {
        console.error('Error loading chats', err);
        setChatsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!user || !db || !activeChatId) {
      setMessages([]);
      return;
    }

    const q = query(collection(db, 'chats', activeChatId, 'messages'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [user, activeChatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const messageText = newMessage.trim();
    if (!messageText || !user || !db || !activeChatId || sending) return;

    setSending(true);
    setSendError(null);
    setNewMessage('');

    try {
      await addDoc(collection(db, 'chats', activeChatId, 'messages'), {
        text: messageText,
        createdAt: serverTimestamp(),
        senderId: user.uid,
        senderName: user.displayName || 'Community Member',
      });

      await setDoc(
        doc(db, 'chats', activeChatId),
        {
          lastMessage: messageText,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err: any) {
      console.error('Failed to send message', err);
      setNewMessage(messageText);
      setSendError('Message could not be sent. Your text has been restored—please try again.');
    } finally {
      setSending(false);
    }
  };

  const getOtherParticipantName = (chat: any) => {
    if (!chat || !chat.participantNames) return 'Neighbor';
    const otherUid = chat.participants?.find((uid: string) => uid !== user?.uid);
    return chat.participantNames[otherUid] || 'Neighbor';
  };

  const formatMsgTime = (timestamp: any) => {
    const date = timestamp?.toDate?.();
    if (!date) return '';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!user) {
    return (
      <main className="max-w-xl mx-auto py-16 px-4 text-center">
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-10 shadow-sm">
          <MessageSquare className="w-10 h-10 text-zinc-700 mx-auto mb-4" aria-hidden="true" />
          <h1 className="text-2xl font-bold text-zinc-900 mb-2">Sign in to view messages</h1>
          <p className="text-sm text-zinc-600 mb-6">
            Chat directly with neighbors to arrange local book pickups and returns.
          </p>
          {onLoginClick && (
            <button
              type="button"
              onClick={onLoginClick}
              className="px-6 py-2.5 bg-zinc-900 text-white font-semibold rounded-full hover:bg-zinc-800 transition text-sm"
            >
              Sign In
            </button>
          )}
        </div>
      </main>
    );
  }

  const activeChat = chats.find((c) => c.id === activeChatId);
  const activeChatName = activeChat ? getOtherParticipantName(activeChat) : targetUserName || 'Conversation';

  return (
    <main className="max-w-6xl mx-auto py-6 md:py-10 px-4 sm:px-6 h-[calc(100vh-140px)] md:h-[82vh] flex flex-col">
      <div className="flex bg-white rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-zinc-200/80 overflow-hidden h-full">
        {/* Sidebar: Chat List (full width on mobile when no active chat; fixed sidebar on md+) */}
        <aside
          aria-label="Conversations"
          className={`${
            activeChatId ? 'hidden md:flex' : 'flex'
          } w-full md:w-1/3 md:min-w-[280px] border-r border-zinc-100 bg-zinc-50 flex-col`}
        >
          <div className="p-5 sm:p-6 border-b border-zinc-200/70 bg-white">
            <h1 className="text-2xl font-extrabold text-zinc-900 tracking-tight">Messages</h1>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
            {chatsLoading ? (
              <div className="py-10 flex justify-center" role="status" aria-label="Loading conversations">
                <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-zinc-900" />
              </div>
            ) : chats.length === 0 ? (
              <p className="text-zinc-600 text-sm text-center mt-8 px-4">
                No conversations yet. Click <strong>Message</strong> on any book listing to coordinate a handoff.
              </p>
            ) : (
              chats.map((chat) => {
                const isActive = activeChatId === chat.id;
                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => {
                      setActiveChatId(chat.id);
                      setSendError(null);
                    }}
                    className={`w-full text-left p-3.5 rounded-2xl transition-all ${
                      isActive
                        ? 'bg-zinc-900 text-white shadow-sm'
                        : 'bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-200/70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold flex-shrink-0 ${
                          isActive ? 'bg-zinc-800 text-white' : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        <UserIcon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h2 className="font-bold text-sm truncate">{getOtherParticipantName(chat)}</h2>
                        <p className={`text-xs truncate mt-0.5 ${isActive ? 'text-zinc-300' : 'text-zinc-600'}`}>
                          {chat.lastMessage || 'Start a conversation'}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Chat Pane (full width on mobile when activeChatId is set) */}
        <section
          aria-label="Active conversation"
          className={`${activeChatId ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-white min-w-0`}
        >
          {activeChatId ? (
            <>
              <div className="px-4 sm:px-6 py-4 border-b border-zinc-200/70 bg-white flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveChatId(null)}
                  aria-label="Back to conversations"
                  className="md:hidden p-2 -ml-1 rounded-xl text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center flex-shrink-0">
                  <UserIcon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-bold text-base text-zinc-900 truncate">{activeChatName}</h2>
                  <p className="text-xs text-zinc-600">Arrange pickup time &amp; location in person</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 bg-zinc-50/40">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-zinc-600 text-sm text-center px-6">
                    Say hello and suggest a safe local spot to exchange the book.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === user.uid;
                    const timeStr = formatMsgTime(msg.createdAt);
                    return (
                      <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMine
                              ? 'bg-zinc-900 text-white rounded-br-md'
                              : 'bg-white border border-zinc-200 text-zinc-900 rounded-bl-md shadow-resting'
                          }`}
                        >
                          <p className="break-words">{msg.text}</p>
                        </div>
                        {timeStr && (
                          <span className="text-xs text-zinc-600 mt-1 px-1 tabular-nums">{timeStr}</span>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {sendError && (
                <div role="alert" className="px-4 py-2 bg-red-50 border-t border-red-200 text-xs text-red-800 font-medium">
                  {sendError}
                </div>
              )}

              <form onSubmit={sendMessage} className="p-3.5 sm:p-4 bg-white border-t border-zinc-200/70 flex gap-2.5">
                <label htmlFor="chat-message-input" className="sr-only">
                  Write a message
                </label>
                <input
                  id="chat-message-input"
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 px-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-full focus:bg-white focus:border-indigo-600 transition-colors text-sm text-zinc-900"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || sending}
                  aria-label="Send message"
                  className="bg-zinc-900 text-white p-3 rounded-full hover:bg-zinc-800 active:scale-[0.98] transition disabled:opacity-50 flex-shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-600 p-8 text-center">
              <div className="w-14 h-14 bg-zinc-100 rounded-full flex items-center justify-center mb-4 text-zinc-600">
                <MessageSquare className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="font-semibold text-zinc-900">Select a conversation</p>
              <p className="text-sm text-zinc-600 mt-1 max-w-xs">
                Choose a neighbor from the left to coordinate book pickups and returns.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
