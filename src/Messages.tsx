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
    <div className="max-w-4xl mx-auto py-12 px-4 h-[80vh] flex flex-col">
      <h2 className="text-3xl font-extrabold text-gray-900 mb-8">Community Chat</h2>
      
      <div className="flex-1 bg-white rounded-t-2xl shadow-sm border border-gray-100 p-6 overflow-y-auto space-y-4">
        {messages.map(msg => (
          <div key={msg.id} className={`flex flex-col ${msg.uid === user?.uid ? 'items-end' : 'items-start'}`}>
            <span className="text-xs text-gray-500 mb-1">{msg.displayName}</span>
            <div className={`px-4 py-2 rounded-2xl max-w-[70%] ${msg.uid === user?.uid ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-gray-100 text-gray-800 rounded-bl-none'}`}>
              {msg.text}
            </div>
          </div>
        ))}
      </div>
      
      <form onSubmit={sendMessage} className="bg-white p-4 rounded-b-2xl shadow-sm border-t-0 border border-gray-100 flex gap-4">
        <input 
          type="text" 
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:ring-indigo-500 focus:border-indigo-500"
          placeholder="Type a message..."
        />
        <button type="submit" className="bg-indigo-600 text-white font-semibold py-2 px-6 rounded-full shadow hover:bg-indigo-700 transition">
          Send
        </button>
      </form>
    </div>
  );
}
