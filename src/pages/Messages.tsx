import { useState, useEffect, useRef } from 'react';
import { db } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import { Send, User as UserIcon } from 'lucide-react';

interface MessagesProps {
  user: any;
  targetUserUid?: string | null;
  targetUserName?: string | null;
}

export default function Messages({ user, targetUserUid, targetUserName }: MessagesProps) {
  const [chats, setChats] = useState<any[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize a new chat if targeted from outside
  useEffect(() => {
    if (user && targetUserUid && targetUserUid !== user.uid) {
      const chatId = [user.uid, targetUserUid].sort().join('_');
      setActiveChatId(chatId);
      
      // Ensure the chat document exists
      const chatRef = doc(db, 'chats', chatId);
      setDoc(chatRef, {
        participants: [user.uid, targetUserUid],
        participantNames: {
          [user.uid]: user.displayName || 'Anonymous',
          [targetUserUid]: targetUserName || 'User'
        },
        updatedAt: serverTimestamp(),
      }, { merge: true }).catch(console.error);
    }
  }, [user, targetUserUid, targetUserName]);

  // Fetch list of chats for the current user
  useEffect(() => {
    if (!user || !db) return;
    
    // We fetch all chats where the user is a participant. 
    // Note: We sort client-side to avoid needing a composite index in Firestore.
    const q = query(collection(db, 'chats'), where('participants', 'array-contains', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      // Sort client side by updatedAt descending
      chatList.sort((a: any, b: any) => {
        const timeA = a.updatedAt?.toMillis() || 0;
        const timeB = b.updatedAt?.toMillis() || 0;
        return timeB - timeA;
      });
      setChats(chatList);
    });

    return () => unsubscribe();
  }, [user]);

  // Fetch messages for the active chat
  useEffect(() => {
    if (!user || !db || !activeChatId) {
      setMessages([]);
      return;
    }
    
    const q = query(collection(db, 'chats', activeChatId, 'messages'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [user, activeChatId]);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !db || !activeChatId) return;

    const messageText = newMessage;
    setNewMessage(''); // optimistic clear

    // Add message to subcollection
    await addDoc(collection(db, 'chats', activeChatId, 'messages'), {
      text: messageText,
      createdAt: serverTimestamp(),
      senderId: user.uid,
      senderName: user.displayName || 'Anonymous',
    });

    // Update the parent chat document's last message and timestamp
    await setDoc(doc(db, 'chats', activeChatId), {
      lastMessage: messageText,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  };

  const getOtherParticipantName = (chat: any) => {
    if (!chat || !chat.participantNames) return 'Unknown User';
    const otherUid = chat.participants.find((uid: string) => uid !== user?.uid);
    return chat.participantNames[otherUid] || 'Unknown User';
  };

  return (
    <div className="max-w-6xl mx-auto py-6 md:py-12 px-4 h-[calc(100vh-140px)] md:h-[85vh] flex flex-col">
      <div className="flex bg-white rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-zinc-100 overflow-hidden h-full">
        
        {/* Sidebar: Chat List */}
        <div className="w-1/3 min-w-[280px] border-r border-zinc-100 bg-zinc-50 flex flex-col">
          <div className="p-6 border-b border-zinc-100 bg-white">
            <h2 className="text-2xl font-black text-zinc-900 tracking-tight">Messages</h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {chats.length === 0 ? (
              <p className="text-zinc-500 text-sm text-center mt-6">No conversations yet.</p>
            ) : (
              chats.map(chat => {
                const isActive = activeChatId === chat.id;
                return (
                  <button
                    key={chat.id}
                    onClick={() => setActiveChatId(chat.id)}
                    className={`w-full text-left p-4 rounded-2xl transition-all duration-200 ${isActive ? 'bg-zinc-900 text-white shadow-md' : 'bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-100'}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${isActive ? 'bg-zinc-800 text-white' : 'bg-indigo-100 text-indigo-700'}`}>
                         <UserIcon size={20} />
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <h4 className="font-bold truncate">{getOtherParticipantName(chat)}</h4>
                        <p className={`text-sm truncate ${isActive ? 'text-zinc-300' : 'text-zinc-500'}`}>
                          {chat.lastMessage || 'Start a conversation'}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Main View: Active Chat */}
        <div className="flex-1 flex flex-col bg-white">
          {activeChatId ? (
            <>
              {/* Chat Header */}
              <div className="p-6 border-b border-zinc-100 flex items-center gap-4 bg-white z-10 shadow-sm">
                 <div className="w-12 h-12 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center">
                    <UserIcon size={24} />
                 </div>
                 <div>
                   <h3 className="text-xl font-bold text-zinc-900">
                     {getOtherParticipantName(chats.find(c => c.id === activeChatId))}
                   </h3>
                 </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-zinc-50/50">
                {messages.map(msg => {
                  const isMe = msg.senderId === user?.uid;
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-slide-up`}>
                      <div className={`px-5 py-3 rounded-2xl max-w-[75%] shadow-sm ${isMe ? 'bg-zinc-900 text-white rounded-br-none' : 'bg-white border border-zinc-100 text-zinc-800 rounded-bl-none'}`}>
                        {msg.text}
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>
              
              {/* Message Input */}
              <form onSubmit={sendMessage} className="bg-white p-4 border-t border-zinc-100 flex gap-4 items-center">
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={e => setNewMessage(e.target.value)}
                  className="flex-1 px-6 py-4 bg-zinc-50 border border-zinc-200 rounded-full focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-colors font-medium"
                  placeholder="Type your message..."
                />
                <button 
                  type="submit" 
                  disabled={!newMessage.trim()}
                  className="bg-zinc-900 text-white p-4 rounded-full shadow-md hover:bg-zinc-800 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  <Send size={20} />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 p-8 text-center">
              <div className="w-24 h-24 bg-zinc-50 rounded-full flex items-center justify-center mb-6 border border-zinc-100">
                <Send size={40} className="text-zinc-300" />
              </div>
              <h3 className="text-2xl font-bold text-zinc-800 mb-2">Your Messages</h3>
              <p className="text-zinc-500 max-w-md">Select a conversation from the sidebar or request a book to start chatting with its owner.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
