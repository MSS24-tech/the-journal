import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Clock3, Copy, Eye, FileText, ImagePlus, LayoutDashboard, Menu, Pencil, Plus, Search, Settings2, Share2, Sparkles, Trash2, X } from 'lucide-react'
import { Editor } from './Editor'
import { starterPosts } from './data'
import { backendConfigurationError, backendEnabled, fetchMessages, fetchSiteContent, isAdminUser, removeMessage, saveSiteContent, submitMessage, supabase, updateMessageRead } from './backend'
import type { Post, SiteMessage, SiteSettings } from './types'
import type { Session } from '@supabase/supabase-js'

const STORAGE_KEY = 'the-journal-posts-v1'
const STARTER_STORY_SEEDED_KEY = 'the-journal-starter-story-seeded-v1'
const MESSAGES_KEY = 'the-journal-messages-v1'
const SETTINGS_KEY = 'the-journal-settings-v1'
const SAMPLE_POST_IDS = new Set(['the-art-of-slow-mornings', 'designing-for-a-human-internet', 'the-city-between-the-lines', 'a-case-for-curiosity'])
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
    const posts = stored.filter(post => !SAMPLE_POST_IDS.has(post.id))
    if (localStorage.getItem(STARTER_STORY_SEEDED_KEY) === 'true') return posts
    localStorage.setItem(STARTER_STORY_SEEDED_KEY, 'true')
    return posts.some(post => starterPosts.some(starter => starter.id === post.id)) ? posts : [...starterPosts, ...posts]
  }
  catch { return [] }
}
function loadMessages(): SiteMessage[] {
  try { const raw = localStorage.getItem(MESSAGES_KEY); return raw ? JSON.parse(raw) as SiteMessage[] : [] }
  catch { return [] }
}
function loadSettings(): SiteSettings {
  try { const raw = localStorage.getItem(SETTINGS_KEY); return raw ? JSON.parse(raw) as SiteSettings : defaultSettings }
  catch { return defaultSettings }
}
function useAdminSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(backendEnabled)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!supabase) return
    let active = true
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      if (error) setError(error.message)
      setSession(data.session)
      setLoading(false)
    }).catch(cause => {
      if (!active) return
      setError(cause instanceof Error ? cause.message : 'Unable to restore admin session.')
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setError('')
      setLoading(false)
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [])
  return { session, loading, error }
}
function useSiteContent(session: Session | null) {
  const [posts, setPosts] = useState<Post[]>(loadPosts)
  const [settings, setSettings] = useState<SiteSettings>(loadSettings)
  const [loading, setLoading] = useState(backendEnabled)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!backendEnabled) return
    let active = true
    const load = async () => {
      try {
        const remote = await fetchSiteContent()
        if (!active) return
        if (remote) {
          setPosts(remote.posts)
          setSettings(remote.settings)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(remote.posts))
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(remote.settings))
        } else if (session) {
          const localPosts = loadPosts()
          const localSettings = loadSettings()
          await saveSiteContent(localPosts, localSettings)
          if (!active) return
          setPosts(localPosts)
          setSettings(localSettings)
          localStorage.setItem(STORAGE_KEY, JSON.stringify(localPosts))
          localStorage.setItem(SETTINGS_KEY, JSON.stringify(localSettings))
        } else {
          setPosts(starterPosts)
          setSettings(defaultSettings)
        }
        setError('')
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load shared website content.')
      } finally {
        if (active) setLoading(false)
      }
    }
    setLoading(true)
    void load()
    const channel = supabase?.channel('site-content-sync').on('postgres_changes', { event: '*', schema: 'public', table: 'site_content' }, payload => {
      const row = payload.new as { posts?: Post[]; settings?: SiteSettings }
      if (row.posts && row.settings) {
        setPosts(row.posts)
        setSettings(row.settings)
      }
    }).subscribe()
    const refresh = () => { void load() }
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      window.removeEventListener('focus', refresh)
      if (channel) void supabase?.removeChannel(channel)
    }
  }, [session?.user.id])
  useEffect(() => {
    if (backendEnabled) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts))
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [posts, settings])
  const persist = async (nextPosts: Post[], nextSettings: SiteSettings) => {
    if (backendEnabled) {
      try {
        await saveSiteContent(nextPosts, nextSettings)
        setError('')
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPosts))
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(nextSettings))
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Unable to save shared content.')
        throw cause
      }
    }
    setPosts(nextPosts)
    setSettings(nextSettings)
  }
  return { posts, settings, setPosts, setSettings, loading, error, persist, setError }
}
function useContactMessages(session: Session | null) {
  const [messages, setMessages] = useState<SiteMessage[]>(loadMessages)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!backendEnabled) localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages))
  }, [messages])
  useEffect(() => {
    if (!backendEnabled) return
    if (!session) {
      setMessages([])
      setError('')
      return
    }
    let active = true
    const load = async () => {
      try {
        const nextMessages = await fetchMessages()
        if (active) { setMessages(nextMessages); setError('') }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load contact messages.')
      }
    }
    void load()
    const channel = supabase?.channel('contact-message-sync').on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, () => { void load() }).subscribe()
    window.addEventListener('focus', load)
    return () => {
      active = false
      window.removeEventListener('focus', load)
      if (channel) void supabase?.removeChannel(channel)
    }
  }, [session?.user.id])
  const addMessage = async (message: Omit<SiteMessage, 'id' | 'read'>) => {
    if (backendEnabled) await submitMessage(message)
    else setMessages(current => [{ ...message, id: crypto.randomUUID(), read: false }, ...current])
  }
  const markRead = async (id: string, read: boolean) => {
    if (backendEnabled) await updateMessageRead(id, read)
    setMessages(current => current.map(message => message.id === id ? { ...message, read } : message))
  }
  const remove = async (id: string) => {
    if (backendEnabled) await removeMessage(id)
    setMessages(current => current.filter(message => message.id !== id))
  }
  return { messages, addMessage, markRead, remove, error }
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
function Contact({ settings, addMessage }: { settings: SiteSettings; addMessage: (message: Omit<SiteMessage, 'id' | 'read'>) => Promise<void> }) {
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setSubmitting(true)
    setError('')
    try {
      await addMessage({ name: String(form.get('name') || ''), email: String(form.get('email') || ''), message: String(form.get('message') || ''), date: new Date().toISOString() })
      setSent(true)
      formElement.reset()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to send your message. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }
  return <><Header/><main className="info-page">
    <section className="info-hero"><div className="eyebrow">CONTACT US</div><h1>Start a conversation<span>.</span></h1><p>Have a story idea, a question or feedback? We'd be glad to hear from you.</p></section>
    <section className="contact-layout"><div className="contact-intro"><div className="eyebrow">WRITE TO US</div><h2>{settings.contactTitle}</h2><p>{settings.contactText}</p></div>
      {sent ? <div className="contact-success"><Check size={20}/><div><strong>Thank you for reaching out.</strong><p>Your message has been received.</p></div></div> :
      <form className="contact-form" onSubmit={event => void submit(event)}>{error && <div className="form-error" role="alert">{error}</div>}<label>NAME<input name="name" required maxLength={120} placeholder="Your name"/></label><label>EMAIL<input name="email" type="email" required maxLength={320} placeholder="you@example.com"/></label><label>MESSAGE<textarea name="message" required maxLength={10000} rows={6} placeholder="How can we help?"/></label><button className="primary-button" type="submit" disabled={submitting}>{submitting ? 'Sending...' : 'Send message'} <ArrowRight size={15}/></button></form>}
    </section>
  </main><Footer/></>
}
function AdminSignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setSubmitting(true)
    setError('')
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
      if (authError) throw authError
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }
  return <main className="admin-login-page"><form className="admin-login" onSubmit={event => void signIn(event)}><img src="/akshara-literary-logo.png" alt="Akshara Literary"/><div className="eyebrow">EDITOR ACCESS</div><h1>Sign in to your dashboard</h1>{error && <div className="form-error" role="alert">{error}</div>}<label>Email<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)}/></label><button className="primary-button" disabled={submitting}>{submitting ? 'Signing in...' : 'Sign in'}</button></form></main>
}
function AdminRoute({ session, authLoading, authError, contentLoading, contentError, onSignOut, children }: {
  session: Session | null
  authLoading: boolean
  authError: string
  contentLoading: boolean
  contentError: string
  onSignOut: () => void
  children: React.ReactNode
}) {
  const [authorized, setAuthorized] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!backendEnabled || !session) { setAuthorized(false); return }
    let active = true
    setChecking(true)
    void isAdminUser(session.user.id).then(value => {
      if (active) { setAuthorized(value); setError('') }
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : 'Unable to verify admin access.')
    }).finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [session?.user.id])
  if (backendConfigurationError) return <main className="admin-login-page"><div className="form-error" role="alert">Supabase environment configuration is incomplete. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.</div></main>
  if (!backendEnabled) return <>{children}</>
  if (authLoading) return <main className="admin-login-page">Checking sign-in...</main>
  if (authError) return <main className="admin-login-page"><div className="form-error" role="alert">{authError}</div></main>
  if (!session) return <AdminSignIn/>
  if (checking) return <main className="admin-login-page">Checking editor access...</main>
  if (error) return <main className="admin-login-page"><div className="form-error" role="alert">{error}</div><button className="secondary-button" onClick={onSignOut}>Sign out</button></main>
  if (!authorized) return <main className="admin-login-page"><div className="form-error" role="alert">This account does not have editor access.</div><button className="secondary-button" onClick={onSignOut}>Sign out</button></main>
  if (contentLoading) return <main className="admin-login-page">Loading shared content...</main>
  if (contentError) return <main className="admin-login-page"><div className="form-error" role="alert">Could not load shared content: {contentError}</div></main>
  return <>{children}</>
}
function Admin({ posts, messages, settings, setSettings, persistContent, markRead, removeMessage: onRemoveMessage, syncError, onSignOut }: {
  posts: Post[]
  messages: SiteMessage[]
  settings: SiteSettings
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>
  persistContent: (posts: Post[], settings: SiteSettings) => Promise<void>
  markRead: (id: string, read: boolean) => Promise<void>
  removeMessage: (id: string) => Promise<void>
  syncError: string
  onSignOut: () => void
}) {
  const [editing, setEditing] = useState<Post | null>(null)
  const [filter, setFilter] = useState('All')
  const [notice, setNotice] = useState('')
  const [activeView, setActiveView] = useState<'overview' | 'messages' | 'pages'>('overview')
  const published = posts.filter(p => p.published).length
  const activeViewLabel = activeView === 'overview' ? 'Dashboard' : activeView === 'messages' ? 'Messages' : 'Website pages'
  const startNew = () => { setEditing(emptyPost()); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const save = async (post: Post) => {
    const nextPosts = posts.some(item => item.id === post.id) ? posts.map(item => item.id === post.id ? post : item) : [post, ...posts]
    try {
      await persistContent(nextPosts, settings)
      setEditing(null)
      setNotice(post.published ? 'Your story is published.' : 'Draft saved successfully.')
    } catch (cause) {
      setNotice(`Could not save story: ${cause instanceof Error ? cause.message : 'Unknown error'}`)
    }
    setTimeout(() => setNotice(''), 5000)
  }
  const remove = async (id: string) => {
    if (!window.confirm('Delete this story permanently?')) return
    try { await persistContent(posts.filter(post => post.id !== id), settings) }
    catch (cause) { setNotice(`Could not delete story: ${cause instanceof Error ? cause.message : 'Unknown error'}`) }
  }
  const togglePublish = async (post: Post) => {
    const nextPosts = posts.map(item => item.id === post.id ? { ...item, published: !item.published } : item)
    try { await persistContent(nextPosts, settings) }
    catch (cause) { setNotice(`Could not update story: ${cause instanceof Error ? cause.message : 'Unknown error'}`) }
  }
  const handleMarkRead = async (id: string, read: boolean) => {
    try { await markRead(id, read) }
    catch (cause) { setNotice(`Could not update message: ${cause instanceof Error ? cause.message : 'Unknown error'}`) }
  }
  const handleRemoveMessage = async (id: string) => {
    try { await onRemoveMessage(id) }
    catch (cause) { setNotice(`Could not delete message: ${cause instanceof Error ? cause.message : 'Unknown error'}`) }
  }
  const savePages = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      await persistContent(posts, settings)
      setNotice('Website pages saved.')
    } catch (cause) {
      setNotice(`Could not save pages: ${cause instanceof Error ? cause.message : 'Unknown error'}`)
    }
    setTimeout(() => setNotice(''), 5000)
  }
  const visible = posts.filter(p => filter === 'All' || (filter === 'Published' ? p.published : !p.published))
  return <div className="admin-shell"><aside className="admin-sidebar"><Link to="/" className="admin-brand" aria-label="Akshara Literary"><img src="/akshara-literary-logo.png" alt="Akshara Literary"/></Link><div className="sidebar-label">WORKSPACE</div><button className={`sidebar-item ${activeView === 'overview' ? 'selected' : ''}`} onClick={() => setActiveView('overview')}><LayoutDashboard size={17}/> Dashboard</button><button className={`sidebar-item ${activeView === 'messages' ? 'selected' : ''}`} onClick={() => setActiveView('messages')}><FileText size={17}/> Messages <span className="side-count">{messages.filter(m => !m.read).length}</span></button><button className={`sidebar-item ${activeView === 'pages' ? 'selected' : ''}`} onClick={() => setActiveView('pages')}><Settings2 size={17}/> Website pages</button><div className="sidebar-spacer"/><Link to="/" className="sidebar-item"><Eye size={17}/> View website <ArrowRight size={14}/></Link><div className="sidebar-foot">AKSHARA LITERARY STUDIO<br/><span>Publishing workspace</span></div></aside>
    <main className="admin-main"><div className="admin-topbar"><div><div className="eyebrow">WORKSPACE / {activeViewLabel.toUpperCase()}</div><h1>Good day, Editor.</h1><p>Manage your journal and public website.</p></div><div className="admin-actions">{activeView === 'overview' && <button className="primary-button" onClick={startNew}><Plus size={17}/> Write a story</button>}{backendEnabled && <button className="secondary-button" onClick={onSignOut}>Sign out</button>}</div></div>
      {!backendEnabled && <div className="sync-warning">Local-only mode: configure Supabase to share changes across devices.</div>}
      {syncError && <div className="form-error" role="alert">{syncError}</div>}
      {notice && <div className="notice"><Check size={16}/>{notice}</div>}
      {activeView === 'messages' && <><div className="admin-list-head"><div><div className="eyebrow">CONTACT INBOX</div><h2>Messages<span>.</span></h2></div></div><div className="messages-list">{messages.length ? messages.map(message => <article className={`message-card ${message.read ? '' : 'unread'}`} key={message.id}><div className="message-meta"><strong>{message.name}</strong><span>{message.email}</span><time>{new Date(message.date).toLocaleString()}</time></div><p>{message.message}</p><div className="message-actions"><button className="secondary-button" onClick={() => void handleMarkRead(message.id, true)}>{message.read ? 'Read' : 'Mark read'}</button><button className="table-delete" title="Delete message" onClick={() => void handleRemoveMessage(message.id)}><Trash2 size={15}/></button></div></article>) : <div className="empty-state"><FileText/><h3>No messages yet</h3><p>Contact form submissions will appear here.</p></div>}</div></>}
      {activeView === 'pages' && <><div className="admin-list-head"><div><div className="eyebrow">PUBLIC WEBSITE</div><h2>Website pages<span>.</span></h2></div></div><form className="page-settings" onSubmit={event => void savePages(event)}><label>INTRODUCTION TITLE<input value={settings.introductionTitle} onChange={e => setSettings(s => ({ ...s, introductionTitle: e.target.value }))}/></label><label>INTRODUCTION TEXT<textarea rows={3} value={settings.introductionText} onChange={e => setSettings(s => ({ ...s, introductionText: e.target.value }))}/></label><label>ABOUT TITLE<input value={settings.aboutTitle} onChange={e => setSettings(s => ({ ...s, aboutTitle: e.target.value }))}/></label><label>ABOUT TEXT<textarea rows={5} value={settings.aboutText} onChange={e => setSettings(s => ({ ...s, aboutText: e.target.value }))}/></label><label>CONTACT TITLE<input value={settings.contactTitle} onChange={e => setSettings(s => ({ ...s, contactTitle: e.target.value }))}/></label><label>CONTACT TEXT<textarea rows={3} value={settings.contactText} onChange={e => setSettings(s => ({ ...s, contactText: e.target.value }))}/></label><button className="primary-button" type="submit"><Check size={16}/> Save page settings</button></form></>}
      {activeView === 'overview' && (editing ? <Editor post={editing} onSave={save} onCancel={() => setEditing(null)}/> : <>
        <div className="stats-grid"><div className="stat-card"><div className="stat-top"><span>TOTAL STORIES</span><FileText size={17}/></div><strong>{posts.length.toString().padStart(2, '0')}</strong><small>All your articles</small></div><div className="stat-card"><div className="stat-top"><span>PUBLISHED</span><Eye size={17}/></div><strong>{published.toString().padStart(2, '0')}</strong><small>Live on your website</small></div><div className="stat-card"><div className="stat-top"><span>DRAFTS</span><Pencil size={17}/></div><strong>{(posts.length - published).toString().padStart(2, '0')}</strong><small>Waiting to be published</small></div></div>
        <div className="admin-list-head"><div><div className="eyebrow">YOUR CONTENT</div><h2>All stories<span>.</span></h2></div><div className="admin-filter">{['All', 'Published', 'Drafts'].map(f => <button key={f} className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div></div>
        <div className="stories-table"><div className="table-header"><span>STORY</span><span>CATEGORY</span><span>STATUS</span><span>DATE</span><span>ACTIONS</span></div>{visible.length ? visible.map(p => <div className="table-row" key={p.id}><div className="table-story"><div className="table-thumb">{p.image ? <img src={p.image} alt=""/> : <BookOpen size={18}/>}</div><div><strong>{p.title || 'Untitled story'}</strong><small>By {p.author}</small></div></div><span className="table-category">{p.category}</span><span><i className={p.published ? 'status-dot live' : 'status-dot'}/>{p.published ? 'Published' : 'Draft'}</span><span className="table-date">{formatDate(p.date)}</span><div className="table-actions"><button title="Edit story" onClick={() => setEditing(p)}><Pencil size={16}/></button><button title={p.published ? 'Unpublish' : 'Publish'} onClick={() => togglePublish(p)}><Eye size={16}/></button><button title="Delete story" onClick={() => remove(p.id)}><Trash2 size={16}/></button></div></div>) : <div className="empty-state"><FileText/><h3>Nothing here yet</h3><p>Create your first story to get started.</p><button className="text-link" onClick={startNew}>Write a story <ArrowRight size={15}/></button></div>}</div>
      </>)}
      <div className="admin-disclaimer"><Settings2 size={15}/>{backendEnabled ? 'Changes sync through the shared Supabase database.' : 'Changes are stored in this browser only; configure Supabase to sync across devices.'}</div>
    </main></div>
}
export default function App() {
  const { session, loading: authLoading, error: authError } = useAdminSession()
  const content = useSiteContent(session)
  const inbox = useContactMessages(session)
  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) content.setError(`Unable to sign out: ${error.message}`)
  }
  const admin = <Admin
    posts={content.posts}
    messages={inbox.messages}
    settings={content.settings}
    setSettings={content.setSettings}
    persistContent={content.persist}
    markRead={inbox.markRead}
    removeMessage={inbox.remove}
    syncError={[content.error, inbox.error].filter(Boolean).join(' · ')}
    onSignOut={() => { void signOut() }}
  />
  return <>{(backendConfigurationError || content.error) && <div className="sync-error-banner" role="alert">{backendConfigurationError ? 'Supabase configuration is incomplete. Cross-device sync is unavailable.' : `Shared content sync error: ${content.error}`}</div>}<Routes>
    <Route path="/" element={<Home posts={content.posts} settings={content.settings}/>} />
    <Route path="/about" element={<About settings={content.settings}/>} />
    <Route path="/contact" element={<Contact settings={content.settings} addMessage={inbox.addMessage}/>} />
    <Route path="/story/:id" element={<Story posts={content.posts}/>} />
    <Route path="/admin" element={<AdminRoute session={session} authLoading={authLoading} authError={authError} contentLoading={content.loading} contentError={content.error} onSignOut={() => { void signOut() }}>{admin}</AdminRoute>} />
    <Route path="*" element={<Home posts={content.posts} settings={content.settings}/>} />
  </Routes></>
}
