import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Clock3, Copy, Eye, FileText, ImagePlus, LayoutDashboard, Menu, Pencil, Plus, Search, Settings2, Share2, Sparkles, Trash2, X } from 'lucide-react'
import { Editor } from './Editor'
import { starterPosts } from './data'
import type { Post, SiteMessage, SiteSettings } from './types'

const STORAGE_KEY = 'the-journal-posts-v1'
const STARTER_STORY_SEEDED_KEY = 'the-journal-starter-story-seeded-v1'
const MESSAGES_KEY = 'the-journal-messages-v1'
const SETTINGS_KEY = 'the-journal-settings-v1'
const defaultSettings: SiteSettings = {
  introductionTitle: 'Stories that make you think.',
  introductionText: 'A journal of ideas, culture and everyday discoveries. Made for the curious, the thoughtful, and everyone in between.',
  aboutTitle: 'A home for ideas, stories and attentive reading.',
  aboutText: 'Akshara Literary is an independent journal for readers who value depth, curiosity and clear expression. We share perspectives on culture, travel, design, ideas, technology and everyday life.',
  contactTitle: 'Every good story begins with a note.',
  contactText: 'Share a little about yourself and what you would like to discuss.'
}
const categories = ['All', 'Culture', 'Design', 'Travel', 'Ideas', 'Technology', 'Lifestyle']
const emptyPost = (): Post => ({ id: crypto.randomUUID(), title: '', excerpt: '', category: 'Culture', author: 'The Journal', date: new Date().toISOString().slice(0, 10), readTime: 5, image: '', content: '<p>Start writing your story...</p>', published: false, featured: false })
function loadPosts(): Post[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const stored = raw ? JSON.parse(raw) as Post[] : []
    const sampleIds = new Set(['the-art-of-slow-mornings', 'designing-for-a-human-internet', 'the-city-between-the-lines', 'a-case-for-curiosity'])
    const posts = stored.filter(post => !sampleIds.has(post.id))
    if (localStorage.getItem(STARTER_STORY_SEEDED_KEY) === 'true') return posts
    localStorage.setItem(STARTER_STORY_SEEDED_KEY, 'true')
    return posts.some(post => starterPosts.some(starter => starter.id === post.id)) ? posts : [...starterPosts, ...posts]
  }
  catch { return [] }
}
function usePosts() {
  const [posts, setPosts] = useState<Post[]>(loadPosts)
  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(posts)) }, [posts])
  return { posts, setPosts }
}
function loadMessages(): SiteMessage[] {
  try { const raw = localStorage.getItem(MESSAGES_KEY); return raw ? JSON.parse(raw) as SiteMessage[] : [] }
  catch { return [] }
}
function useMessages() {
  const [messages, setMessages] = useState<SiteMessage[]>(loadMessages)
  useEffect(() => { localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages)) }, [messages])
  return { messages, setMessages }
}
function loadSettings(): SiteSettings {
  try { const raw = localStorage.getItem(SETTINGS_KEY); return raw ? JSON.parse(raw) as SiteSettings : defaultSettings }
  catch { return defaultSettings }
}
function useSettings() {
  const [settings, setSettings] = useState<SiteSettings>(loadSettings)
  useEffect(() => { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) }, [settings])
  return { settings, setSettings }
}
const formatDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
function Header() {
  const [open, setOpen] = useState(false)
  return <header className="site-header"><div className="header-inner">
    <Link to="/" className="brand" aria-label="Akshara Literary"><img src="/akshara-literary-logo.png" alt="Akshara Literary"/></Link>
    <nav className={open ? 'main-nav nav-open' : 'main-nav'}>
      <NavLink to="/" end onClick={() => setOpen(false)}>Home</NavLink><a href="/#latest" onClick={() => setOpen(false)}>Stories</a><NavLink to="/about" onClick={() => setOpen(false)}>About</NavLink><NavLink to="/contact" onClick={() => setOpen(false)}>Contact</NavLink>
    </nav>
    <button className="icon-button mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button>
  </div></header>
}
function Footer() { return <footer className="site-footer"><div className="footer-top"><div><img className="footer-logo" src="/akshara-literary-logo.png" alt="Akshara Literary"/><nav className="footer-links"><Link to="/about">About</Link><Link to="/contact">Contact</Link><a href="/#latest">Stories</a></nav></div><div className="footer-note">READ WIDELY. THINK DEEPLY.<br/>STAY CURIOUS.</div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Akshara Literary</span><span>Independent stories, considered perspectives.</span></div></footer> }
function PostCard({ post, index = 0 }: { post: Post; index?: number }) {
  return <Link to={`/story/${post.id}`} className={`post-card ${index === 0 ? 'first-card' : ''}`}>
    <div className="card-image">{post.image ? <img src={post.image} alt="" loading="lazy"/> : <div className="image-placeholder"><BookOpen/></div>}<span className="image-arrow"><ArrowUpRightIcon/></span></div>
    <div className="card-meta"><span>{post.category}</span><span>{post.readTime} MIN READ</span></div>
    <h3>{post.title}</h3><p>{post.excerpt}</p><div className="card-author">By {post.author} <span>·</span> {formatDate(post.date)}</div>
  </Link>
}
function ArrowUpRightIcon() { return <ArrowRight size={17}/> }
function StorySharing({ post }: { post: Post }) {
  const [feedback, setFeedback] = useState('')
  const [copyFailed, setCopyFailed] = useState(false)
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopyFailed(false)
      setFeedback('Story link copied.')
    } catch {
      setCopyFailed(true)
      setFeedback('Could not copy the link automatically. Select and copy it below.')
    }
  }
  const share = async () => {
    if (!navigator.share) {
      await copyLink()
      return
    }
    try {
      await navigator.share({ title: post.title, text: post.excerpt, url: window.location.href })
      setFeedback('Story shared.')
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setFeedback('Sharing failed. You can copy the link instead.')
    }
  }
  return <div className="story-share">
    <button className="share-button" onClick={() => void share()}><Share2 size={15}/> Share</button>
    <button className="share-button" onClick={() => void copyLink()}><Copy size={15}/> Copy link</button>
    <span className="share-feedback" aria-live="polite">{feedback}</span>
    {copyFailed && <input className="share-url" aria-label="Story URL to copy" readOnly value={window.location.href} onFocus={event => event.currentTarget.select()}/>}
  </div>
}
function Home({ posts, settings }: { posts: Post[]; settings: SiteSettings }) {
  const [category, setCategory] = useState('All')
  const [query, setQuery] = useState('')
  const published = posts.filter(p => p.published)
  const featured = published.find(p => p.featured) || published[0]
  const filtered = useMemo(() => published.filter(p => (category === 'All' || p.category === category) && `${p.title} ${p.excerpt} ${p.author}`.toLowerCase().includes(query.toLowerCase())), [published, category, query])
  return <><Header/><main>
    <section className="hero-wrap"><div className="hero-kicker"><span className="kicker-line"/><span>THE ART OF PAYING ATTENTION</span></div><div className="hero-heading"><h1>{settings.introductionTitle}</h1><p>{settings.introductionText}</p></div>
      {featured && <Link to={`/story/${featured.id}`} className="feature-story"><div className="feature-image">{featured.image && <img src={featured.image} alt=""/>}<span className="feature-label"><Sparkles size={13}/> EDITOR'S PICK</span></div><div className="feature-copy"><div className="eyebrow">{featured.category} <span>—</span> FEATURED STORY</div><h2>{featured.title}</h2><p>{featured.excerpt}</p><div className="feature-byline">By {featured.author} <span>·</span> {featured.readTime} min read</div><span className="text-link">Read the story <ArrowRight size={16}/></span></div></Link>}
    </section>
    <section className="latest-section" id="latest"><div className="section-heading"><div><div className="eyebrow">A LITTLE SOMETHING TO READ</div><h2>Latest stories<span>.</span></h2></div><div className="search-wrap"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search stories..."/></div></div>
      <div className="category-row">{categories.map(c => <button key={c} onClick={() => setCategory(c)} className={category === c ? 'category-chip active' : 'category-chip'}>{c}</button>)}</div>
      {filtered.length ? <div className="post-grid">{filtered.map((p, i) => <PostCard key={p.id} post={p} index={i}/>)}</div> : <div className="empty-state"><BookOpen/><h3>No stories found</h3><p>Try another search or category.</p></div>}
    </section>
    <section className="newsletter"><div className="newsletter-mark">✳</div><div><div className="eyebrow">A NOTE FROM THE JOURNAL</div><h2>Good ideas deserve<br/><em>good company.</em></h2></div><p>Take a moment. Read something meaningful. Come back whenever you need a fresh perspective.</p></section>
  </main><Footer/></>
}
function Story({ posts }: { posts: Post[] }) {
  const { id } = useParams(); const post = posts.find(p => p.id === id && p.published)
  if (!post) return <><Header/><div className="not-found"><h1>Story not found.</h1><Link to="/">Back to the journal <ArrowRight size={15}/></Link></div><Footer/></>
  const related = posts.filter(p => p.published && p.id !== post.id && p.category === post.category).slice(0, 2)
  return <><Header/><main className="story-page"><Link to="/" className="back-link"><ArrowLeft size={15}/> Back to all stories</Link><div className="story-header"><div className="eyebrow">{post.category} <span>—</span> {formatDate(post.date)}</div><h1>{post.title}</h1><p className="story-excerpt">{post.excerpt}</p><div className="story-byline"><span className="author-avatar">{post.author.charAt(0)}</span><span>Written by <strong>{post.author}</strong></span><span className="byline-dot">·</span><span><Clock3 size={14}/> {post.readTime} min read</span></div><StorySharing post={post}/></div>
    {post.image && <div className="story-cover"><img src={post.image} alt={post.title}/></div>}<article className="article-body" dangerouslySetInnerHTML={{ __html: post.content }}/><div className="article-end"><span>✳</span><p>Thank you for reading The Journal.</p></div>
    {related.length > 0 && <section className="related-section"><div className="eyebrow">KEEP EXPLORING</div><h2>More to discover<span>.</span></h2><div className="post-grid">{related.map((p, i) => <PostCard key={p.id} post={p} index={i}/>)}</div></section>}
  </main><Footer/></>
}
function About({ settings }: { settings: SiteSettings }) {
  return <><Header/><main className="info-page">
    <section className="info-hero"><div className="eyebrow">ABOUT AKSHARA</div><h1>Words for a more<br/><em>thoughtful world.</em></h1></section>
    <section className="about-layout"><div className="about-portrait-frame"><img src="/akshara-about-portrait.png" alt="Portrait"/></div><div className="about-copy"><div className="eyebrow">OUR PURPOSE</div><h2>{settings.aboutTitle}</h2><p>{settings.aboutText}</p></div></section>
  </main><Footer/></>
}
function Contact({ settings, setMessages }: { settings: SiteSettings; setMessages: React.Dispatch<React.SetStateAction<SiteMessage[]>> }) {
  const [sent, setSent] = useState(false)
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setMessages(current => [{ id: crypto.randomUUID(), name: String(form.get('name') || ''), email: String(form.get('email') || ''), message: String(form.get('message') || ''), date: new Date().toISOString(), read: false }, ...current])
    setSent(true)
    event.currentTarget.reset()
  }
  return <><Header/><main className="info-page">
    <section className="info-hero"><div className="eyebrow">CONTACT US</div><h1>Start a conversation<span>.</span></h1><p>Have a story idea, a question or feedback? We'd be glad to hear from you.</p></section>
    <section className="contact-layout"><div className="contact-intro"><div className="eyebrow">WRITE TO US</div><h2>{settings.contactTitle}</h2><p>{settings.contactText}</p></div>
      {sent ? <div className="contact-success"><Check size={20}/><div><strong>Thank you for reaching out.</strong><p>Your message has been received.</p></div></div> :
      <form className="contact-form" onSubmit={submit}><label>NAME<input name="name" required placeholder="Your name"/></label><label>EMAIL<input name="email" type="email" required placeholder="you@example.com"/></label><label>MESSAGE<textarea name="message" required rows={6} placeholder="How can we help?"/></label><button className="primary-button" type="submit">Send message <ArrowRight size={15}/></button></form>}
    </section>
  </main><Footer/></>
}
function Admin({ posts, setPosts, messages, setMessages, settings, setSettings }: {
  posts: Post[]
  setPosts: React.Dispatch<React.SetStateAction<Post[]>>
  messages: SiteMessage[]
  setMessages: React.Dispatch<React.SetStateAction<SiteMessage[]>>
  settings: SiteSettings
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>
}) {
  const [editing, setEditing] = useState<Post | null>(null)
  const [filter, setFilter] = useState('All')
  const [notice, setNotice] = useState('')
  const [activeView, setActiveView] = useState<'overview' | 'messages' | 'pages'>('overview')
  const published = posts.filter(p => p.published).length
  const activeViewLabel = activeView === 'overview' ? 'Dashboard' : activeView === 'messages' ? 'Messages' : 'Website pages'
  const startNew = () => { setEditing(emptyPost()); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const save = (post: Post) => { setPosts(current => current.some(p => p.id === post.id) ? current.map(p => p.id === post.id ? post : p) : [post, ...current]); setEditing(null); setNotice(post.published ? 'Your story is published.' : 'Draft saved successfully.'); setTimeout(() => setNotice(''), 3000) }
  const remove = (id: string) => { if (window.confirm('Delete this story permanently from this browser?')) setPosts(current => current.filter(p => p.id !== id)) }
  const togglePublish = (post: Post) => setPosts(current => current.map(p => p.id === post.id ? { ...p, published: !p.published } : p))
  const visible = posts.filter(p => filter === 'All' || (filter === 'Published' ? p.published : !p.published))
  return <div className="admin-shell"><aside className="admin-sidebar"><Link to="/" className="admin-brand" aria-label="Akshara Literary"><img src="/akshara-literary-logo.png" alt="Akshara Literary"/></Link><div className="sidebar-label">WORKSPACE</div><button className={`sidebar-item ${activeView === 'overview' ? 'selected' : ''}`} onClick={() => setActiveView('overview')}><LayoutDashboard size={17}/> Dashboard</button><button className={`sidebar-item ${activeView === 'messages' ? 'selected' : ''}`} onClick={() => setActiveView('messages')}><FileText size={17}/> Messages <span className="side-count">{messages.filter(m => !m.read).length}</span></button><button className={`sidebar-item ${activeView === 'pages' ? 'selected' : ''}`} onClick={() => setActiveView('pages')}><Settings2 size={17}/> Website pages</button><div className="sidebar-spacer"/><Link to="/" className="sidebar-item"><Eye size={17}/> View website <ArrowRight size={14}/></Link><div className="sidebar-foot">AKSHARA LITERARY STUDIO<br/><span>Publishing workspace</span></div></aside>
    <main className="admin-main"><div className="admin-topbar"><div><div className="eyebrow">WORKSPACE / {activeViewLabel.toUpperCase()}</div><h1>Good day, Editor.</h1><p>Manage your journal and public website.</p></div>{activeView === 'overview' && <button className="primary-button" onClick={startNew}><Plus size={17}/> Write a story</button>}</div>
      {notice && <div className="notice"><Check size={16}/>{notice}</div>}
      {activeView === 'messages' && <><div className="admin-list-head"><div><div className="eyebrow">CONTACT INBOX</div><h2>Messages<span>.</span></h2></div></div><div className="messages-list">{messages.length ? messages.map(message => <article className={`message-card ${message.read ? '' : 'unread'}`} key={message.id}><div className="message-meta"><strong>{message.name}</strong><span>{message.email}</span><time>{new Date(message.date).toLocaleString()}</time></div><p>{message.message}</p><div className="message-actions"><button className="secondary-button" onClick={() => setMessages(current => current.map(m => m.id === message.id ? { ...m, read: true } : m))}>{message.read ? 'Read' : 'Mark read'}</button><button className="table-delete" title="Delete message" onClick={() => setMessages(current => current.filter(m => m.id !== message.id))}><Trash2 size={15}/></button></div></article>) : <div className="empty-state"><FileText/><h3>No messages yet</h3><p>Contact form submissions will appear here.</p></div>}</div></>}
      {activeView === 'pages' && <><div className="admin-list-head"><div><div className="eyebrow">PUBLIC WEBSITE</div><h2>Website pages<span>.</span></h2></div></div><form className="page-settings" onSubmit={event => { event.preventDefault(); setNotice('Page settings saved.'); setTimeout(() => setNotice(''), 3000) }}><label>INTRODUCTION TITLE<input value={settings.introductionTitle} onChange={e => setSettings(s => ({ ...s, introductionTitle: e.target.value }))}/></label><label>INTRODUCTION TEXT<textarea rows={3} value={settings.introductionText} onChange={e => setSettings(s => ({ ...s, introductionText: e.target.value }))}/></label><label>ABOUT TITLE<input value={settings.aboutTitle} onChange={e => setSettings(s => ({ ...s, aboutTitle: e.target.value }))}/></label><label>ABOUT TEXT<textarea rows={5} value={settings.aboutText} onChange={e => setSettings(s => ({ ...s, aboutText: e.target.value }))}/></label><label>CONTACT TITLE<input value={settings.contactTitle} onChange={e => setSettings(s => ({ ...s, contactTitle: e.target.value }))}/></label><label>CONTACT TEXT<textarea rows={3} value={settings.contactText} onChange={e => setSettings(s => ({ ...s, contactText: e.target.value }))}/></label><button className="primary-button" type="submit"><Check size={16}/> Save page settings</button></form></>}
      {activeView === 'overview' && (editing ? <Editor post={editing} onSave={save} onCancel={() => setEditing(null)}/> : <>
        <div className="stats-grid"><div className="stat-card"><div className="stat-top"><span>TOTAL STORIES</span><FileText size={17}/></div><strong>{posts.length.toString().padStart(2, '0')}</strong><small>All your articles</small></div><div className="stat-card"><div className="stat-top"><span>PUBLISHED</span><Eye size={17}/></div><strong>{published.toString().padStart(2, '0')}</strong><small>Live on your website</small></div><div className="stat-card"><div className="stat-top"><span>DRAFTS</span><Pencil size={17}/></div><strong>{(posts.length - published).toString().padStart(2, '0')}</strong><small>Waiting to be published</small></div></div>
        <div className="admin-list-head"><div><div className="eyebrow">YOUR CONTENT</div><h2>All stories<span>.</span></h2></div><div className="admin-filter">{['All', 'Published', 'Drafts'].map(f => <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div></div>
        <div className="stories-table"><div className="table-header"><span>STORY</span><span>CATEGORY</span><span>STATUS</span><span>DATE</span><span>ACTIONS</span></div>{visible.length ? visible.map(p => <div className="table-row" key={p.id}><div className="table-story"><div className="table-thumb">{p.image ? <img src={p.image} alt=""/> : <BookOpen size={18}/>}</div><div><strong>{p.title || 'Untitled story'}</strong><small>By {p.author}</small></div></div><span className="table-category">{p.category}</span><span><i className={p.published ? 'status-dot live' : 'status-dot'}/>{p.published ? 'Published' : 'Draft'}</span><span className="table-date">{formatDate(p.date)}</span><div className="table-actions"><button title="Edit story" onClick={() => setEditing(p)}><Pencil size={16}/></button><button title={p.published ? 'Unpublish' : 'Publish'} onClick={() => togglePublish(p)}><Eye size={16}/></button><button title="Delete story" onClick={() => remove(p.id)}><Trash2 size={16}/></button></div></div>) : <div className="empty-state"><FileText/><h3>Nothing here yet</h3><p>Create your first story to get started.</p><button className="text-link" onClick={startNew}>Write a story <ArrowRight size={15}/></button></div>}</div>
      </>)}
      <div className="admin-disclaimer"><Settings2 size={15}/> Changes are stored in this browser only. This workspace has no login or server-side access control.</div>
    </main></div>
}
export default function App() {
  const { posts, setPosts } = usePosts()
  const { messages, setMessages } = useMessages()
  const { settings, setSettings } = useSettings()
  return <Routes><Route path="/" element={<Home posts={posts} settings={settings}/>} /><Route path="/about" element={<About settings={settings}/>} /><Route path="/contact" element={<Contact settings={settings} setMessages={setMessages}/>} /><Route path="/story/:id" element={<Story posts={posts}/>} /><Route path="/admin" element={<Admin posts={posts} setPosts={setPosts} messages={messages} setMessages={setMessages} settings={settings} setSettings={setSettings}/>} /><Route path="*" element={<Home posts={posts} settings={settings}/>} /></Routes>
}
