import { useState, useEffect } from 'react';
import { db } from './firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';

export default function Messages({ user }: { user: any }) {
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    if (!user || !db) return;
    
    const q = query(collection(db, 'messages'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [user]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !db) return;

    await addDoc(collection(db, 'messages'), {
      text: newMessage,
      createdAt: serverTimestamp(),
      uid: user.uid,
      displayName: user.displayName || 'Anonymous',
    });

    setNewMessage('');
  };

  return (
    <div className="max-w-4xl mx-auto py-6 md:py-12 px-4 h-[calc(100vh-140px)] md:h-[80vh] flex flex-col">
      <h2 className="text-3xl font-extrabold text-zinc-900 mb-8 tracking-tight">Community Chat</h2>
      
      <div className="flex-1 bg-white rounded-t-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-zinc-100 p-6 overflow-y-auto space-y-6">
        {messages.map(msg => (
          <div key={msg.id} className={`flex flex-col ${msg.uid === user?.uid ? 'items-end' : 'items-start'} animate-slide-up`}>
            <span className="text-xs text-zinc-400 mb-1.5 ml-1 mr-1">{msg.displayName}</span>
            <div className={`px-5 py-3 rounded-2xl max-w-[75%] shadow-sm ${msg.uid === user?.uid ? 'bg-zinc-900 text-white rounded-br-none' : 'bg-zinc-100 text-zinc-800 rounded-bl-none'}`}>
              {msg.text}
            </div>
          </div>
        ))}
      </div>
      
      <form onSubmit={sendMessage} className="bg-white p-4 rounded-b-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border-t-0 border border-zinc-100 flex gap-4">
        <input 
          type="text" 
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          className="flex-1 px-5 py-3 bg-zinc-50 border border-zinc-200 rounded-full focus:outline-none focus:ring-1 focus:ring-zinc-900 focus:border-zinc-900 transition-colors"
          placeholder="Type a message..."
        />
        <button type="submit" className="bg-zinc-900 text-white font-semibold py-3 px-8 rounded-full shadow-md hover:bg-zinc-800 transition">
          Send
        </button>
      </form>
    </div>
  );
}
