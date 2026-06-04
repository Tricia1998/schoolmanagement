import React, { useState, useEffect } from 'react';
import { Volume2, Plus, X, Trash2, Pencil, Check } from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
export interface ECDItem {
  id: string;
  name: string;
  category: 'Animals' | 'Fruits' | 'Vegetables' | 'Colors' | 'Shapes' | 'Numbers' | 'Letters' | 'Objects';
  imageUrl: string;
  description: string;
  funFact?: string;
}

// ── Seed Data ──────────────────────────────────────────────────────────────
const SEED_ITEMS: ECDItem[] = [
  { id: 'ecd001', name: 'Lion', category: 'Animals', imageUrl: '🦁', description: 'A lion is a big cat that lives in Africa. Lions are called the king of the jungle!', funFact: 'Lions can sleep up to 20 hours a day!' },
  { id: 'ecd002', name: 'Elephant', category: 'Animals', imageUrl: '🐘', description: 'An elephant is the largest land animal. It has a long trunk and big ears.', funFact: 'Elephants can remember things for many years!' },
  { id: 'ecd003', name: 'Giraffe', category: 'Animals', imageUrl: '🦒', description: 'A giraffe is a very tall animal with a long neck. It eats leaves from tall trees.', funFact: 'Giraffes are the tallest animals in the world!' },
  { id: 'ecd004', name: 'Zebra', category: 'Animals', imageUrl: '🦓', description: 'A zebra looks like a horse with black and white stripes.', funFact: 'Every zebra has a unique stripe pattern, like fingerprints!' },
  { id: 'ecd005', name: 'Apple', category: 'Fruits', imageUrl: '🍎', description: 'An apple is a round, red fruit that is sweet and crunchy. Apples are very healthy!', funFact: 'There are more than 7,500 types of apples!' },
  { id: 'ecd006', name: 'Banana', category: 'Fruits', imageUrl: '🍌', description: 'A banana is a long, yellow fruit. It is soft and sweet inside.', funFact: 'Bananas grow in bunches called hands!' },
  { id: 'ecd007', name: 'Orange', category: 'Fruits', imageUrl: '🍊', description: 'An orange is a round, orange fruit. It is juicy and full of vitamin C.', funFact: 'Oranges can help you stay healthy and strong!' },
  { id: 'ecd008', name: 'Watermelon', category: 'Fruits', imageUrl: '🍉', description: 'A watermelon is a big, green fruit with red, juicy inside. It has black seeds.', funFact: 'Watermelons are 92% water!' },
  { id: 'ecd009', name: 'Carrot', category: 'Vegetables', imageUrl: '🥕', description: 'A carrot is a long, orange vegetable that grows underground. Carrots are crunchy!', funFact: 'Carrots help you see better in the dark!' },
  { id: 'ecd010', name: 'Tomato', category: 'Vegetables', imageUrl: '🍅', description: 'A tomato is a round, red vegetable. It is juicy and used in many foods.', funFact: 'Tomatoes are actually fruits, not vegetables!' },
  { id: 'ecd011', name: 'Red', category: 'Colors', imageUrl: '🔴', description: 'Red is a bright, warm color. Apples, roses, and fire trucks are red.', funFact: 'Red is often used for stop signs!' },
  { id: 'ecd012', name: 'Blue', category: 'Colors', imageUrl: '🔵', description: 'Blue is a cool, calm color. The sky and ocean are blue.', funFact: 'Blue is the most popular favorite color in the world!' },
  { id: 'ecd013', name: 'Yellow', category: 'Colors', imageUrl: '🟡', description: 'Yellow is a bright, happy color. The sun and bananas are yellow.', funFact: 'Yellow makes people feel cheerful and energetic!' },
  { id: 'ecd014', name: 'Green', category: 'Colors', imageUrl: '🟢', description: 'Green is the color of grass and leaves. It reminds us of nature.', funFact: 'Green means go on traffic lights!' },
  { id: 'ecd015', name: 'Circle', category: 'Shapes', imageUrl: '⭕', description: 'A circle is a round shape with no corners. Balls and wheels are circles.', funFact: 'A circle has no beginning and no end!' },
  { id: 'ecd016', name: 'Square', category: 'Shapes', imageUrl: '🟦', description: 'A square has four equal sides and four corners. Windows are often square.', funFact: 'All sides of a square are the same length!' },
  { id: 'ecd017', name: 'Triangle', category: 'Shapes', imageUrl: '🔺', description: 'A triangle has three sides and three corners. Pizza slices are triangles!', funFact: 'Triangles are very strong shapes used in buildings!' },
  { id: 'ecd018', name: 'Star', category: 'Shapes', imageUrl: '⭐', description: 'A star has five points. Stars shine in the night sky.', funFact: 'Stars are actually giant balls of hot gas!' },
  { id: 'ecd019', name: 'One', category: 'Numbers', imageUrl: '1️⃣', description: 'One is the first number. It means a single thing.', funFact: 'One is the smallest counting number!' },
  { id: 'ecd020', name: 'Two', category: 'Numbers', imageUrl: '2️⃣', description: 'Two means a pair. You have two eyes, two ears, and two hands!', funFact: 'Two is the only even prime number!' },
  { id: 'ecd021', name: 'Three', category: 'Numbers', imageUrl: '3️⃣', description: 'Three comes after two. A triangle has three sides.', funFact: 'Many fairy tales have three characters!' },
  { id: 'ecd022', name: 'Ball', category: 'Objects', imageUrl: '⚽', description: 'A ball is round and you can play with it. You can kick, throw, or bounce a ball.', funFact: 'The oldest ball ever found is over 4,500 years old!' },
  { id: 'ecd023', name: 'Book', category: 'Objects', imageUrl: '📚', description: 'A book has pages with words and pictures. Books help us learn and imagine.', funFact: 'Reading books makes your brain stronger!' },
  { id: 'ecd024', name: 'Car', category: 'Objects', imageUrl: '🚗', description: 'A car has four wheels and takes people from place to place.', funFact: 'The first cars did not have steering wheels!' },
];

const CATEGORIES = ['All', 'Animals', 'Fruits', 'Vegetables', 'Colors', 'Shapes', 'Numbers', 'Letters', 'Objects'];
const ITEM_CATEGORIES = ['Animals', 'Fruits', 'Vegetables', 'Colors', 'Shapes', 'Numbers', 'Letters', 'Objects'];

// Suggested emojis grouped by category for the picker
const EMOJI_SUGGESTIONS: Record<string, string[]> = {
  Animals:    ['🦁','🐘','🦒','🦓','🐯','🦊','🐻','🐼','🐨','🦋','🐸','🐢','🦜','🐬','🦈','🐙','🦅','🐓','🐄','🐑','🐖','🐕','🐈','🐇','🐿️','🦔'],
  Fruits:     ['🍎','🍌','🍊','🍉','🍇','🍓','🍒','🍑','🥭','🍍','🥝','🍋','🍈','🫐','🍐','🍏'],
  Vegetables: ['🥕','🍅','🥦','🌽','🥑','🧅','🧄','🥔','🍆','🥒','🌶️','🫑','🥬','🥗'],
  Colors:     ['🔴','🔵','🟡','🟢','🟠','🟣','⚫','⚪','🟤','🔶','🔷','🔸','🔹'],
  Shapes:     ['⭕','🟦','🔺','⭐','🔷','🔶','🔸','🔹','💠','🔘','🔲','🔳'],
  Numbers:    ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'],
  Letters:    ['🅰️','🅱️','🆎','🆑','🆒','🆓','🆔','🆕','🆖','🆗','🆘','🆙','🆚'],
  Objects:    ['⚽','📚','🚗','✏️','🎒','🖊️','📐','📏','🔭','🔬','🎨','🎵','🎸','🎹','🏠','🚂','✈️','🚀','💡','📱','💻','⌚','📷','🎁'],
};

// ── Component ──────────────────────────────────────────────────────────────
interface Props {
  currentUserRole?: string;
}

const BLANK_FORM = {
  name: '',
  category: 'Animals' as ECDItem['category'],
  imageUrl: '',
  description: '',
  funFact: '',
};

export default function ECDModule({ currentUserRole }: Props) {
  const [items, setItems] = useState<ECDItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedItem, setSelectedItem] = useState<ECDItem | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Admin form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...BLANK_FORM });
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [adminMode, setAdminMode] = useState(false); // toggle to show delete/edit buttons on cards

  const canEdit = currentUserRole === 'Super Admin' || currentUserRole === 'Administrator' || currentUserRole === 'Teacher';

  // Load ECD items from database
  useEffect(() => {
    async function loadECDItems() {
      try {
        const response = await fetch('/api/load-all');
        const data = await response.json();
        if (data.ecdItems && data.ecdItems.length > 0) {
          setItems(data.ecdItems);
        } else {
          // Use seed data if no items in database
          setItems(SEED_ITEMS);
        }
      } catch (err) {
        console.error('Failed to load ECD items:', err);
        setItems(SEED_ITEMS);
      } finally {
        setIsLoading(false);
      }
    }
    loadECDItems();
  }, []);

  // Save item to database
  const saveItem = async (item: ECDItem) => {
    try {
      await fetch('/api/ecd-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
    } catch (err) {
      console.error('Failed to save ECD item:', err);
    }
  };

  // Delete item from database
  const deleteItem = async (id: string) => {
    try {
      await fetch(`/api/ecd-items/${id}`, { method: 'DELETE' });
    } catch (err) {
      console.error('Failed to delete ECD item:', err);
    }
  };

  const filteredItems = categoryFilter === 'All'
    ? items
    : items.filter(item => item.category === categoryFilter);

  // ── Speech ──────────────────────────────────────────────────────────────
  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) { alert('Your browser does not support text-to-speech.'); return; }
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.8; u.pitch = 1.2; u.volume = 1;
    u.onend = () => setIsSpeaking(false);
    u.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(u);
  };

  const handleItemClick = (item: ECDItem) => {
    if (adminMode) return; // don't speak while in edit mode
    setSelectedItem(item);
    speakText(`This is a ${item.name}. ${item.description}${item.funFact ? ` Fun fact: ${item.funFact}` : ''}`);
  };

  const handleRepeat = () => {
    if (selectedItem)
      speakText(`This is a ${selectedItem.name}. ${selectedItem.description}${selectedItem.funFact ? ` Fun fact: ${selectedItem.funFact}` : ''}`);
  };

  // ── Admin CRUD ───────────────────────────────────────────────────────────
  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...BLANK_FORM });
    setShowEmojiPicker(false);
    setShowForm(true);
  };

  const openEditForm = (item: ECDItem) => {
    setEditingId(item.id);
    setForm({ name: item.name, category: item.category, imageUrl: item.imageUrl, description: item.description, funFact: item.funFact || '' });
    setShowEmojiPicker(false);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.imageUrl.trim() || !form.description.trim()) {
      alert('Name, icon/emoji, and description are required.'); return;
    }
    if (editingId) {
      const updated = { ...items.find(it => it.id === editingId)!, ...form };
      setItems(prev => prev.map(it => it.id === editingId ? updated : it));
      if (selectedItem?.id === editingId) setSelectedItem(updated);
      await saveItem(updated);
    } else {
      const newId = 'ecd' + Date.now();
      const newItem = { id: newId, ...form } as ECDItem;
      setItems(prev => [...prev, newItem]);
      await saveItem(newItem);
    }
    setShowForm(false);
    setEditingId(null);
    setForm({ ...BLANK_FORM });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this ECD item?')) return;
    setItems(prev => prev.filter(it => it.id !== id));
    if (selectedItem?.id === id) setSelectedItem(null);
    await deleteItem(id);
  };

  // ── Render ───────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">📚</div>
          <p className="text-lg font-black text-slate-600">Loading ECD items...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tight text-slate-900">ECD Learning Center</h2>
          <p className="text-slate-500 mt-1">Click on any picture to hear about it! 🎵</p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <button
              onClick={() => { setAdminMode(m => !m); setShowForm(false); }}
              className={`font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all ${adminMode ? 'bg-amber-500 text-white' : 'bg-white text-slate-700'}`}
            >
              <Pencil className="w-4 h-4" />
              {adminMode ? 'Exit Edit Mode' : 'Edit Mode'}
            </button>
            <button
              onClick={openAddForm}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-4 py-3 rounded-2xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all"
            >
              <Plus className="w-4 h-4" />
              Add New Item
            </button>
          </div>
        )}
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Items', value: items.length, color: 'bg-pink-50 text-pink-700 border-pink-200', emoji: '🎨' },
          { label: 'Animals', value: items.filter(i => i.category === 'Animals').length, color: 'bg-amber-50 text-amber-700 border-amber-200', emoji: '🦁' },
          { label: 'Fruits', value: items.filter(i => i.category === 'Fruits').length, color: 'bg-red-50 text-red-700 border-red-200', emoji: '🍎' },
          { label: 'Shapes', value: items.filter(i => i.category === 'Shapes').length, color: 'bg-blue-50 text-blue-700 border-blue-200', emoji: '⭐' },
        ].map(stat => (
          <div key={stat.label} className={`rounded-2xl border-2 p-4 ${stat.color}`}>
            <div className="text-3xl mb-1">{stat.emoji}</div>
            <div className="text-2xl font-black">{stat.value}</div>
            <div className="text-xs font-black uppercase tracking-wider mt-1 opacity-70">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* ── Add / Edit Form Modal ── */}
      {showForm && canEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-3xl shadow-[8px_8px_0px_#0f172a] w-full max-w-lg max-h-[90vh] overflow-y-auto">
            {/* Modal header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between rounded-t-3xl">
              <h3 className="font-black text-lg">{editingId ? '✏️ Edit ECD Item' : '➕ Add New ECD Item'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">

              {/* Emoji / Icon picker */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Icon / Emoji *</label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 border-2 border-slate-900 rounded-2xl flex items-center justify-center text-4xl bg-slate-50 shrink-0">
                    {form.imageUrl || '?'}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      placeholder="Paste emoji or image URL"
                      value={form.imageUrl}
                      onChange={e => { setForm(f => ({ ...f, imageUrl: e.target.value })); setShowEmojiPicker(false); }}
                      className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-500"
                    />
                    <button type="button" onClick={() => setShowEmojiPicker(p => !p)}
                      className="text-xs font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800 underline">
                      {showEmojiPicker ? 'Hide Suggestions' : '🎨 Pick from suggestions'}
                    </button>
                  </div>
                </div>

                {/* Emoji suggestion grid */}
                {showEmojiPicker && (
                  <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Suggestions for: {form.category}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(EMOJI_SUGGESTIONS[form.category] || []).map(emoji => (
                        <button key={emoji} type="button"
                          onClick={() => { setForm(f => ({ ...f, imageUrl: emoji })); setShowEmojiPicker(false); }}
                          className={`text-2xl p-2 rounded-xl border-2 hover:border-indigo-500 hover:bg-indigo-50 transition-all ${form.imageUrl === emoji ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-white'}`}>
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Name *</label>
                <input type="text" required placeholder="e.g. Mango"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Category */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Category *</label>
                <div className="grid grid-cols-4 gap-2">
                  {ITEM_CATEGORIES.map(cat => (
                    <button key={cat} type="button"
                      onClick={() => { setForm(f => ({ ...f, category: cat as ECDItem['category'] })); setShowEmojiPicker(false); }}
                      className={`py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all ${form.category === cat ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Description * (spoken aloud to children)</label>
                <textarea required rows={3} placeholder="e.g. A mango is a sweet, yellow fruit that grows on trees in Africa."
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              {/* Fun Fact */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Fun Fact (optional)</label>
                <input type="text" placeholder="e.g. Mangoes are the most eaten fruit in the world!"
                  value={form.funFact}
                  onChange={e => setForm(f => ({ ...f, funFact: e.target.value }))}
                  className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-200 transition-all">
                  Cancel
                </button>
                <button type="submit"
                  className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] transition-all flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" />
                  {editingId ? 'Save Changes' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Category Filter ── */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {CATEGORIES.map(cat => (
          <button key={cat} onClick={() => setCategoryFilter(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all border-2 ${
              categoryFilter === cat
                ? 'bg-indigo-600 text-white border-slate-900 shadow-[3px_3px_0px_#0f172a]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}>
            {cat}
          </button>
        ))}
      </div>

      {/* ── Admin mode banner ── */}
      {adminMode && canEdit && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl px-5 py-3 flex items-center gap-3">
          <Pencil className="w-5 h-5 text-amber-600 shrink-0" />
          <p className="text-sm font-black text-amber-800">
            Edit Mode — hover over any card to edit or delete it. Click <span className="underline">Exit Edit Mode</span> when done.
          </p>
        </div>
      )}

      {/* ── Selected Item Detail ── */}
      {selectedItem && !adminMode && (
        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_#0f172a] p-6 text-white">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="text-9xl">{selectedItem.imageUrl}</div>
            <div className="flex-1 text-center md:text-left">
              <h3 className="text-4xl font-black mb-3">{selectedItem.name}</h3>
              <p className="text-lg leading-relaxed mb-2">{selectedItem.description}</p>
              {selectedItem.funFact && (
                <div className="bg-white/20 rounded-xl p-3 mt-3">
                  <p className="text-sm font-black">✨ Fun Fact: {selectedItem.funFact}</p>
                </div>
              )}
              <button onClick={handleRepeat} disabled={isSpeaking}
                className="mt-4 bg-white text-indigo-700 font-black text-sm uppercase tracking-widest px-6 py-3 rounded-xl border-2 border-slate-900 flex items-center gap-2 shadow-[3px_3px_0px_#0f172a] hover:-translate-y-0.5 transition-all disabled:opacity-50 mx-auto md:mx-0">
                <Volume2 className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                {isSpeaking ? 'Speaking...' : 'Repeat'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Items Grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {filteredItems.map(item => (
          <div key={item.id} className="relative group">
            <button
              onClick={() => handleItemClick(item)}
              className={`w-full bg-white border-2 border-slate-900 rounded-2xl shadow-[3px_3px_0px_#0f172a] p-6 hover:shadow-[6px_6px_0px_#0f172a] hover:-translate-y-1 transition-all ${
                selectedItem?.id === item.id && !adminMode ? 'ring-4 ring-indigo-500' : ''
              } ${adminMode ? 'opacity-80 cursor-default' : ''}`}
            >
              <div className="text-6xl mb-3 group-hover:scale-110 transition-transform">{item.imageUrl}</div>
              <div className="text-sm font-black text-slate-900">{item.name}</div>
              <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider mt-1">{item.category}</div>
            </button>

            {/* Admin overlay buttons */}
            {adminMode && canEdit && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-slate-900/40 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => openEditForm(item)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white p-2.5 rounded-xl border-2 border-white shadow-md transition-all"
                  title="Edit item"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="bg-rose-600 hover:bg-rose-700 text-white p-2.5 rounded-xl border-2 border-white shadow-md transition-all"
                  title="Delete item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Add new card shortcut (admin only) */}
        {canEdit && (
          <button onClick={openAddForm}
            className="bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl p-6 hover:border-indigo-400 hover:bg-indigo-50 transition-all flex flex-col items-center justify-center gap-2 text-slate-400 hover:text-indigo-600 min-h-[140px]">
            <Plus className="w-8 h-8" />
            <span className="text-xs font-black uppercase tracking-widest">Add Item</span>
          </button>
        )}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          <div className="text-5xl mb-3">🔍</div>
          <p className="font-black text-lg">No items in this category yet.</p>
          {canEdit && <p className="text-sm mt-1">Click <strong>Add New Item</strong> to get started.</p>}
        </div>
      )}

      {/* ── How to Use ── */}
      <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <div className="text-3xl">👂</div>
          <div>
            <h4 className="text-sm font-black text-amber-900 mb-1">How to Use</h4>
            <ul className="text-xs text-amber-800 space-y-1">
              <li>• Click on any picture to hear its name and description</li>
              <li>• Use the category buttons to filter items</li>
              <li>• Click "Repeat" to hear the description again</li>
              <li>• Make sure your device volume is turned on!</li>
              {canEdit && <li>• <strong>Administrators & Teachers:</strong> Use "Add New Item" or "Edit Mode" to manage content</li>}
            </ul>
          </div>
        </div>
      </div>

    </div>
  );
}
