import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";

// ---------------------------------------------------------------------------
// Seed data — used the first time the site runs, then handed off to storage
// ---------------------------------------------------------------------------
const SEED_POSTS = [
  {
    id: "slow-thinking",
    title: "On Slow Thinking",
    date: "2026-02-14",
    tag: "attention",
    readTime: 6,
    excerpt:
      "Most of what we call insight is just patience wearing a clever disguise. A note on why the best ideas arrive late.",
    content: [
      "There is a particular kind of thought that only shows up after you have stopped looking for it. You sit with a problem, turn it over a few times, get nowhere, and then — three days later, in the shower, unrelated to anything — the shape of it arrives whole.",
      "I used to think this was luck. Now I think it is closer to digestion. The mind needs time to break an idea down into parts small enough to reassemble into something new. Rushing that process doesn't skip the work, it just hides it from you.",
      "The practical version of this: write the question down before you're ready to answer it. Let it sit somewhere you'll see it again. Not because delay is a virtue in itself, but because it gives the slow part of your thinking room to finish its sentence.",
      "None of this is an argument against urgency. Some problems really do need an answer today. But most of the ones we treat that way don't — we just prefer the discomfort of forcing an answer to the discomfort of not having one yet.",
    ],
  },
  {
    id: "keeping-diaries",
    title: "Why We Keep Diaries We Never Reread",
    date: "2026-01-22",
    tag: "memory",
    readTime: 5,
    excerpt:
      "The diary is not a record for the future self. It is an instrument for the present one — and that changes everything about how to use it.",
    content: [
      "Ask anyone who keeps a diary how often they go back and read old entries, and the honest answer is almost always: rarely, if ever. This seems like it should be evidence against the practice. I think it's evidence about what the practice is actually for.",
      "Writing a diary entry is less like filing a document and more like wringing out a cloth. The value is in the wringing, not the cloth. By the time the page is full, the thing that needed to be said has been said — to yourself, by yourself — and the record becomes almost incidental.",
      "This is why advice like 'write for your future self' often misses the point and makes the practice feel like a chore. You're not writing for anyone. You're using language as a pressure valve, and that works whether or not a single word of it is ever read again.",
    ],
  },
  {
    id: "margin-notes",
    title: "In Defense of Writing in Books",
    date: "2025-12-03",
    tag: "reading",
    readTime: 4,
    excerpt:
      "A clean copy is a book you haven't argued with yet. Notes in the margin are the record of a real conversation.",
    content: [
      "There's a school of thought that treats an unmarked book as the ideal — pristine, resellable, respectful of the object. I understand the impulse and I don't share it. A book with nothing written in it is a book you agreed with silently the whole way through, which is either very rare or a little suspicious.",
      "The margin is where the actual reading happens. The main text is the author's half of the conversation; the margin is yours. A question mark next to a claim, a date next to a passage that suddenly meant something personal, a single word — 'no' — next to a sentence you'll spend years disagreeing with.",
      "I've started buying a second copy of any book I love enough to lend out, specifically so I can keep my marked-up original. The clean copy goes to a friend. The messy one stays home, doing the job books are actually for.",
    ],
  },
  {
    id: "unfinished-work",
    title: "The Unfinished Thing on Purpose",
    date: "2025-11-10",
    tag: "craft",
    readTime: 7,
    excerpt:
      "Every good draft has a moment where it's technically incomplete and emotionally exactly right. Most edits after that point make it worse.",
    content: [
      "There's a stage in almost any piece of work — a paragraph, a painting, a piece of code — where it has said the thing it needed to say, but hasn't yet said everything it could say. I've come to believe that gap is not a flaw to close. It's where the reader or viewer does their own work.",
      "Overwork tends to happen for one of two reasons: fear that the piece isn't finished, or fear that you aren't. Neither fear is really about the work. Learning to tell the difference between 'this needs more' and 'I need reassurance' is most of what craft turns out to be.",
      "The tell, for me, is speed. Genuine revision slows down as it gets closer to done — small, careful moves. Anxious revision speeds up, because it's not trying to improve the piece anymore, it's trying to outrun a feeling.",
    ],
  },
  {
    id: "attention-economy",
    title: "Attention Was Never the Right Metaphor",
    date: "2025-10-01",
    tag: "attention",
    readTime: 5,
    excerpt:
      "We talk about attention like it's currency, spent and earned. But currency doesn't change shape depending on what you buy with it. Attention does.",
    content: [
      "The economic metaphor for attention has been useful enough that we've stopped noticing how strange it is. Money is fungible — a dollar spent on coffee is identical to a dollar spent on rent. Attention isn't like that at all. An hour spent reading closely leaves you a different person than an hour spent scrolling, even if both cost you exactly one hour.",
      "This matters because 'protecting your attention' has come to mean something like budgeting — fewer withdrawals, more savings. But the better question isn't how much attention you're spending, it's what shape it's being poured into. A full hour of shallow attention and a full hour of deep attention are not the same resource at different volumes. They're different resources.",
      "If that's right, the goal isn't attention minimalism. It's finding the containers — the books, the rooms, the conversations — that pull your attention into a shape worth having.",
    ],
  },
];

const EDITOR_PASSPHRASE = "letmewrite"; // change this to your own — see note in chat

// ---------------------------------------------------------------------------
// Storage helpers — degrade gracefully if window.storage isn't present
// (e.g. when this is deployed outside the Claude artifact preview)
// ---------------------------------------------------------------------------
const hasStorage = typeof window !== "undefined" && !!window.storage;

async function storageGet(key, shared) {
  if (!hasStorage) return null;
  try {
    const result = await window.storage.get(key, shared);
    return result ? result.value : null;
  } catch {
    return null;
  }
}

async function storageSet(key, value, shared) {
  if (!hasStorage) return false;
  try {
    const result = await window.storage.set(key, value, shared);
    return !!result;
  } catch {
    return false;
  }
}

function formatDate(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function useReveal(deps) {
  const containerRef = useRef(null);
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const items = root.querySelectorAll("[data-reveal]");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return containerRef;
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
export default function App() {
  const [view, setView] = useState("home");
  const [activePostId, setActivePostId] = useState(null);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState(null);
  const [theme, setTheme] = useState("light");
  const [progress, setProgress] = useState(0);

  // posts + loading
  const [posts, setPosts] = useState(SEED_POSTS);
  const [postsLoading, setPostsLoading] = useState(true);
  const [saveNotice, setSaveNotice] = useState("");

  // editor gate
  const [editorUnlocked, setEditorUnlocked] = useState(false);
  const [showGate, setShowGate] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [gateError, setGateError] = useState("");

  // new post form
  const [showNewPostForm, setShowNewPostForm] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formTag, setFormTag] = useState("");
  const [formExcerpt, setFormExcerpt] = useState("");
  const [formBody, setFormBody] = useState("");
  const [formError, setFormError] = useState("");

  // delete confirm
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  // comments
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentName, setCommentName] = useState("");
  const [commentText, setCommentText] = useState("");

  // newsletter (cosmetic only — see note in chat)
  const [subscribed, setSubscribed] = useState(false);
  const [email, setEmail] = useState("");

  // ---- load posts once on mount ----
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const raw = await storageGet("posts-list", true);
      if (cancelled) return;
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPosts(parsed);
            setPostsLoading(false);
            return;
          }
        } catch {
          // fall through to seeding
        }
      }
      setPosts(SEED_POSTS);
      setPostsLoading(false);
      storageSet("posts-list", JSON.stringify(SEED_POSTS), true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistPosts = useCallback(async (updated) => {
    const ok = await storageSet("posts-list", JSON.stringify(updated), true);
    if (!ok && hasStorage) {
      setSaveNotice("Couldn't save — your change may not persist after refresh.");
      setTimeout(() => setSaveNotice(""), 4000);
    }
  }, []);

  const TAGS = useMemo(() => Array.from(new Set(posts.map((p) => p.tag))), [posts]);

  const activePost = useMemo(
    () => posts.find((p) => p.id === activePostId) || null,
    [posts, activePostId]
  );

  const relatedPosts = useMemo(() => {
    if (!activePost) return [];
    return posts.filter((p) => p.tag === activePost.tag && p.id !== activePost.id).slice(0, 2);
  }, [activePost, posts]);

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      const matchesTag = !activeTag || p.tag === activeTag;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q);
      return matchesTag && matchesQuery;
    });
  }, [posts, query, activeTag]);

  const homeRef = useReveal([filtered.length, view, postsLoading]);

  // ---- reading progress bar ----
  useEffect(() => {
    if (view !== "post") {
      setProgress(0);
      return;
    }
    function onScroll() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      setProgress(Math.min(100, Math.max(0, pct)));
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [view]);

  // ---- load comments whenever the open post changes ----
  useEffect(() => {
    if (view !== "post" || !activePost) return;
    let cancelled = false;
    setCommentsLoading(true);
    (async () => {
      const raw = await storageGet(`comments:${activePost.id}`, true);
      if (cancelled) return;
      let list = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) list = parsed;
        } catch {
          list = [];
        }
      }
      setCommentsByPost((prev) => ({ ...prev, [activePost.id]: list }));
      setCommentsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [view, activePost]);

  function openPost(id) {
    setActivePostId(id);
    setView("post");
    setCommentName("");
    setCommentText("");
    window.scrollTo?.({ top: 0, behavior: "instant" });
  }

  function goHome() {
    setView("home");
    setActivePostId(null);
    setPendingDeleteId(null);
  }

  function toggleTheme() {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  }

  function handleSubscribe(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
  }

  function handleGateSubmit(e) {
    e.preventDefault();
    if (passInput === EDITOR_PASSPHRASE) {
      setEditorUnlocked(true);
      setShowGate(false);
      setGateError("");
      setPassInput("");
    } else {
      setGateError("That's not it — try again.");
    }
  }

  function handleNewPostSubmit(e) {
    e.preventDefault();
    const title = formTitle.trim();
    const bodyRaw = formBody.trim();
    if (!title || !bodyRaw) {
      setFormError("A title and some body text are both required.");
      return;
    }
    const contentParas = bodyRaw
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    const wordCount = bodyRaw.split(/\s+/).filter(Boolean).length;
    const readTime = Math.max(1, Math.round(wordCount / 200));
    const excerpt = formExcerpt.trim() || contentParas[0].slice(0, 140) + "…";
    const tag = (formTag.trim() || "general").toLowerCase();
    const newPost = {
      id: `${slugify(title)}-${Date.now().toString(36)}`,
      title,
      date: new Date().toISOString().slice(0, 10),
      tag,
      readTime,
      excerpt,
      content: contentParas,
      isCustom: true,
    };
    const updated = [newPost, ...posts];
    setPosts(updated);
    persistPosts(updated);
    setFormTitle("");
    setFormTag("");
    setFormExcerpt("");
    setFormBody("");
    setFormError("");
    setShowNewPostForm(false);
  }

  function requestDelete(id) {
    setPendingDeleteId(id);
  }

  function confirmDelete(id) {
    const updated = posts.filter((p) => p.id !== id);
    setPosts(updated);
    persistPosts(updated);
    setPendingDeleteId(null);
    if (activePostId === id) goHome();
  }

  function resetDemoData() {
    setPosts(SEED_POSTS);
    persistPosts(SEED_POSTS);
    setPendingDeleteId(null);
  }

  function handleAddComment(e) {
    e.preventDefault();
    if (!activePost) return;
    const name = commentName.trim() || "Anonymous";
    const text = commentText.trim();
    if (!text) return;
    const comment = { id: Date.now().toString(36), name, text, ts: Date.now() };
    const updated = [...(commentsByPost[activePost.id] || []), comment];
    setCommentsByPost((prev) => ({ ...prev, [activePost.id]: updated }));
    storageSet(`comments:${activePost.id}`, JSON.stringify(updated), true);
    setCommentText("");
  }

  const activeComments = activePost ? commentsByPost[activePost.id] || [] : [];

  return (
    <div className={`margins-root ${theme === "dark" ? "dark" : ""}`}>
      <style>{CSS}</style>

      {view === "post" && (
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      <header className="site-header">
        <button className="brand" onClick={goHome} aria-label="Margins — home">
          <span className="brand-mark" aria-hidden="true">§</span>
          <span className="brand-name">Margins</span>
        </button>
        <div className="header-right">
          <nav className="site-nav">
            <button className={`nav-link ${view === "home" ? "is-active" : ""}`} onClick={goHome}>
              Essays
            </button>
            <a className="nav-link" href="#about-margins" onClick={() => setView("home")}>
              About
            </a>
          </nav>
          <button
            className="icon-btn"
            onClick={() => setShowGate((s) => !s)}
            aria-label="Editor tools"
            title="Editor tools"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path
                d="M4 16l1-4 8-8 3 3-8 8-4 1z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          >
            {theme === "light" ? (
              <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
                <path
                  d="M10 2v2M10 16v2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M2 10h2M16 10h2M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true">
                <path
                  d="M15.5 12.3A6.5 6.5 0 0 1 7.7 4.5a6.8 6.8 0 0 0-2.2 1.6 6.5 6.5 0 0 0 9.2 9.2 6.8 6.8 0 0 0 1.6-2.2 6.5 6.5 0 0 1-0.8-0.8z"
                  fill="currentColor"
                />
              </svg>
            )}
          </button>
        </div>
      </header>

      {showGate && !editorUnlocked && (
        <div className="gate-bar">
          <form onSubmit={handleGateSubmit} className="gate-form">
            <span className="ui-font gate-label">Editor passphrase:</span>
            <input
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              autoFocus
            />
            <button type="submit">Unlock</button>
            {gateError && <span className="gate-error">{gateError}</span>}
          </form>
        </div>
      )}

      {showGate && editorUnlocked && (
        <div className="gate-bar">
          <span className="ui-font gate-label">Editor mode is on.</span>
          <button className="text-btn" onClick={() => setShowNewPostForm((s) => !s)}>
            {showNewPostForm ? "Close form" : "+ New post"}
          </button>
          <button className="text-btn" onClick={resetDemoData}>
            Reset sample content
          </button>
          <button
            className="text-btn"
            onClick={() => {
              setEditorUnlocked(false);
              setShowGate(false);
            }}
          >
            Lock
          </button>
        </div>
      )}

      {saveNotice && <div className="save-notice">{saveNotice}</div>}

      {view === "home" && (
        <main className="home" ref={homeRef}>
          <section className="hero" data-reveal>
            <p className="eyebrow">A commonplace book, published</p>
            <h1>
              Notes from the <em>edge</em> of an idea.
            </h1>
            <p className="hero-sub">
              Short essays on attention, memory, and the work of thinking things through slowly.
              New notes most weeks.
            </p>
          </section>

          {showNewPostForm && editorUnlocked && (
            <form className="new-post-form" onSubmit={handleNewPostSubmit} data-reveal>
              <h3>Write a new post</h3>
              <input
                type="text"
                placeholder="Title"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
              />
              <input
                type="text"
                placeholder="Tag (e.g. attention, craft, reading)"
                value={formTag}
                onChange={(e) => setFormTag(e.target.value)}
              />
              <textarea
                placeholder="Excerpt (optional — auto-generated if left blank)"
                rows={2}
                value={formExcerpt}
                onChange={(e) => setFormExcerpt(e.target.value)}
              />
              <textarea
                placeholder="Body — separate paragraphs with a blank line"
                rows={8}
                value={formBody}
                onChange={(e) => setFormBody(e.target.value)}
              />
              {formError && <p className="form-error">{formError}</p>}
              <div className="form-actions">
                <button type="submit">Publish</button>
                <button type="button" className="text-btn" onClick={() => setShowNewPostForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <section className="controls" data-reveal>
            <label className="search" htmlFor="search-input">
              <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
                <circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
                <line x1="13.2" y1="13.2" x2="18" y2="18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              <input
                id="search-input"
                type="text"
                placeholder="Search essays…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <div className="tag-row" role="group" aria-label="Filter by topic">
              <button className={`tag-chip ${!activeTag ? "is-active" : ""}`} onClick={() => setActiveTag(null)}>
                All
              </button>
              {TAGS.map((t) => (
                <button
                  key={t}
                  className={`tag-chip ${activeTag === t ? "is-active" : ""}`}
                  onClick={() => setActiveTag(activeTag === t ? null : t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </section>

          <section className="post-list" aria-label="Essays">
            {postsLoading && <p className="empty-state">Loading essays…</p>}
            {!postsLoading && filtered.length === 0 && (
              <p className="empty-state">No essays match that search. Try a different word, or clear the filter.</p>
            )}
            {!postsLoading &&
              filtered.map((post, i) => (
                <article
                  className="post-card"
                  key={post.id}
                  data-reveal
                  style={{ transitionDelay: `${Math.min(i, 5) * 60}ms` }}
                >
                  <div className="post-card-hit">
                    <button className="post-card-link" onClick={() => openPost(post.id)} aria-label={`Read “${post.title}”`}>
                      <div className="margin-col">
                        <time dateTime={post.date}>{formatDate(post.date)}</time>
                        <span className="dot" aria-hidden="true">·</span>
                        <span className="read-time">{post.readTime} min</span>
                        <span className="tag-label">{post.tag}</span>
                      </div>
                      <div className="content-col">
                        <h2>{post.title}</h2>
                        <p>{post.excerpt}</p>
                        <span className="read-more">Read the note →</span>
                      </div>
                    </button>
                    {editorUnlocked && (
                      <div className="post-card-admin">
                        {pendingDeleteId === post.id ? (
                          <>
                            <button className="text-btn danger" onClick={() => confirmDelete(post.id)}>
                              Confirm delete
                            </button>
                            <button className="text-btn" onClick={() => setPendingDeleteId(null)}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button className="text-btn danger" onClick={() => requestDelete(post.id)}>
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
          </section>

          <section className="newsletter" data-reveal>
            {subscribed ? (
              <p className="newsletter-thanks">You're on the list — the next note lands in your inbox.</p>
            ) : (
              <>
                <div className="newsletter-copy">
                  <h3>Get the next note</h3>
                  <p>One short essay, whenever there's something worth saying. No noise.</p>
                </div>
                <form className="newsletter-form" onSubmit={handleSubscribe}>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-label="Email address"
                  />
                  <button type="submit">Subscribe</button>
                </form>
              </>
            )}
          </section>

          <section id="about-margins" className="about" data-reveal>
            <h3>About this margin</h3>
            <p>
              Margins is a small, slow blog. Nothing here is optimized for speed-reading — these
              are essays meant to be argued with, the way you'd argue with a good book. Pull one
              up, get out a pen if you have one, and disagree in the margin.
            </p>
          </section>
        </main>
      )}

      {view === "post" && activePost && (
        <main className="post-view">
          <button className="back-link" onClick={goHome}>
            ← All essays
          </button>

          <article>
            <div className="post-meta">
              <time dateTime={activePost.date}>{formatDate(activePost.date)}</time>
              <span className="dot" aria-hidden="true">·</span>
              <span>{activePost.readTime} min read</span>
              <span className="dot" aria-hidden="true">·</span>
              <span className="tag-label">{activePost.tag}</span>
            </div>
            <h1>{activePost.title}</h1>
            <div className="post-body">
              {activePost.content.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </article>

          {relatedPosts.length > 0 && (
            <section className="related">
              <h3>More on {activePost.tag}</h3>
              <div className="related-list">
                {relatedPosts.map((post) => (
                  <button key={post.id} className="related-card" onClick={() => openPost(post.id)}>
                    <span className="related-date">{formatDate(post.date)}</span>
                    <span className="related-title">{post.title}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="comments">
            <h3>Discussion {activeComments.length > 0 ? `(${activeComments.length})` : ""}</h3>

            {commentsLoading && <p className="empty-state">Loading comments…</p>}

            {!commentsLoading && activeComments.length === 0 && (
              <p className="empty-state">No comments yet — be the first to respond.</p>
            )}

            {!commentsLoading && activeComments.length > 0 && (
              <ul className="comment-list">
                {activeComments.map((c) => (
                  <li key={c.id} className="comment">
                    <div className="comment-head">
                      <span className="comment-name">{c.name}</span>
                      <span className="comment-time">
                        {new Date(c.ts).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                    <p className="comment-text">{c.text}</p>
                  </li>
                ))}
              </ul>
            )}

            <form className="comment-form" onSubmit={handleAddComment}>
              <input
                type="text"
                placeholder="Your name (optional)"
                value={commentName}
                onChange={(e) => setCommentName(e.target.value)}
              />
              <textarea
                placeholder="Add to the margin…"
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <button type="submit">Post comment</button>
            </form>
          </section>

          <div className="post-footer">
            <button className="back-link" onClick={goHome}>
              ← Back to all essays
            </button>
          </div>
        </main>
      )}

      <footer className="site-footer">
        <span>Margins — notes from the edge of an idea.</span>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,500&family=Inter:wght@400;500;600&display=swap');

.margins-root {
  --paper: #EDE7DB;
  --paper-raised: #F5F1E7;
  --ink: #20302B;
  --ink-soft: #46574F;
  --accent: #A6532C;
  --accent-soft: #C98B57;
  --line: #C9BFA8;
  --focus: #1F5F73;
  --danger: #B23A3A;

  background: var(--paper);
  color: var(--ink);
  font-family: 'Fraunces', 'Iowan Old Style', Georgia, serif;
  min-height: 100%;
  line-height: 1.5;
  transition: background 0.3s ease, color 0.3s ease;
}

.margins-root.dark {
  --paper: #182420;
  --paper-raised: #1F2E29;
  --ink: #EAE6DA;
  --ink-soft: #A9B6AE;
  --accent: #E0895A;
  --accent-soft: #C5723F;
  --line: #33443C;
  --focus: #7FD1E8;
  --danger: #E07A7A;
}

.margins-root *, .margins-root *::before, .margins-root *::after { box-sizing: border-box; }
.margins-root button { font-family: inherit; cursor: pointer; background: none; border: none; color: inherit; }
.margins-root a { color: inherit; }
.margins-root :focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
.ui-font { font-family: 'Inter', -apple-system, ui-sans-serif, system-ui, sans-serif; }

.margins-root input, .margins-root textarea {
  font-family: 'Inter', -apple-system, ui-sans-serif, system-ui, sans-serif;
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 0.55rem 0.8rem;
  font-size: 0.92rem;
  outline: none;
}

.margins-root input:focus, .margins-root textarea:focus { border-color: var(--accent-soft); }

.progress-track { position: fixed; top: 0; left: 0; width: 100%; height: 3px; z-index: 50; }
.progress-fill { height: 100%; background: var(--accent); transition: width 0.1s linear; }

[data-reveal] { opacity: 1; transform: translateY(14px); transition: opacity 0.55s ease, transform 0.55s ease; }
[data-reveal].is-visible { opacity: 1; transform: translateY(0); }

.site-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 1.5rem clamp(1.25rem, 5vw, 3rem); border-bottom: 1px solid var(--line);
}
.brand { display: flex; align-items: baseline; gap: 0.4rem; }
.brand-mark { font-size: 1.4rem; color: var(--accent); }
.brand-name { font-size: 1.15rem; letter-spacing: 0.02em; font-weight: 600; }
.header-right { display: flex; align-items: center; gap: 0.9rem; }
.site-nav {
  display: flex; gap: 1.5rem; font-family: 'Inter', -apple-system, ui-sans-serif, system-ui, sans-serif;
  font-size: 0.85rem; letter-spacing: 0.06em; text-transform: uppercase;
}
.nav-link { position: relative; padding-bottom: 3px; }
.nav-link.is-active, .nav-link:hover { color: var(--accent); }

.theme-toggle, .icon-btn {
  display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;
  border-radius: 999px; border: 1px solid var(--line); color: var(--ink-soft);
  transition: color 0.15s ease, border-color 0.15s ease, transform 0.2s ease;
}
.theme-toggle:hover { color: var(--accent); border-color: var(--accent-soft); transform: rotate(12deg); }
.icon-btn:hover { color: var(--accent); border-color: var(--accent-soft); }

.gate-bar {
  background: var(--paper-raised); border-bottom: 1px solid var(--line);
  padding: 0.7rem clamp(1.25rem, 5vw, 3rem); display: flex; align-items: center; gap: 0.8rem; flex-wrap: wrap;
}
.gate-form { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.gate-label { font-size: 0.85rem; color: var(--ink-soft); }
.gate-form input { padding: 0.35rem 0.7rem; font-size: 0.85rem; }
.gate-form button, .gate-bar > button {
  font-family: 'Inter', sans-serif; font-size: 0.82rem; font-weight: 600;
  padding: 0.4rem 0.9rem; border-radius: 999px; background: var(--ink); color: var(--paper);
}
.gate-error { color: var(--danger); font-size: 0.82rem; }
.text-btn {
  font-family: 'Inter', sans-serif; font-size: 0.82rem; color: var(--accent);
  text-decoration: underline; text-underline-offset: 3px;
}
.text-btn.danger { color: var(--danger); }

.save-notice {
  font-family: 'Inter', sans-serif; font-size: 0.82rem; color: var(--danger);
  text-align: center; padding: 0.5rem; background: var(--paper-raised);
}

.home, .post-view { max-width: 780px; margin: 0 auto; padding: clamp(2rem, 6vw, 4rem) clamp(1.25rem, 5vw, 2rem) 4rem; }
.hero { padding-bottom: 2.25rem; margin-bottom: 2.25rem; border-bottom: 1px solid var(--line); }
.eyebrow {
  font-family: 'Inter', sans-serif; font-size: 0.78rem; letter-spacing: 0.12em;
  text-transform: uppercase; color: var(--accent); margin: 0 0 0.75rem;
}
.hero h1 { font-size: clamp(2.1rem, 5vw, 3.1rem); line-height: 1.12; margin: 0 0 0.9rem; font-weight: 500; letter-spacing: -0.01em; }
.hero h1 em { font-style: italic; font-weight: 500; color: var(--accent); }
.hero-sub { font-family: 'Inter', sans-serif; color: var(--ink-soft); font-size: 1.02rem;  margin: 0; }

.new-post-form {
  display: flex; flex-direction: column; gap: 0.7rem; padding: 1.5rem;
  border: 1px solid var(--line); border-radius: 10px; background: var(--paper-raised); margin-bottom: 2rem;
}
.new-post-form h3 { margin: 0 0 0.3rem; font-size: 1.05rem; }
.form-error { color: var(--danger); font-family: 'Inter', sans-serif; font-size: 0.85rem; margin: 0; }
.form-actions { display: flex; gap: 1rem; align-items: center; }
.form-actions button[type="submit"] {
  font-family: 'Inter', sans-serif; font-size: 0.85rem; font-weight: 600;
  padding: 0.55rem 1.1rem; border-radius: 999px; background: var(--ink); color: var(--paper);
}

.controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.9rem; margin-bottom: 2.25rem; }
.search {
  display: flex; align-items: center; gap: 0.5rem; border: 1px solid var(--line); border-radius: 999px;
  padding: 0.5rem 0.9rem; color: var(--ink-soft); background: var(--paper-raised); flex: 1 1 220px; transition: border-color 0.15s ease;
}
.search:focus-within { border-color: var(--accent-soft); }
.search input { border: none; background: none; padding: 0; width: 100%; }
.tag-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.tag-chip {
  font-family: 'Inter', sans-serif; font-size: 0.78rem; letter-spacing: 0.03em; padding: 0.4rem 0.8rem;
  border-radius: 999px; border: 1px solid var(--line); color: var(--ink-soft); white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.tag-chip:hover { border-color: var(--accent-soft); color: var(--ink); }
.tag-chip.is-active { background: var(--ink); border-color: var(--ink); color: var(--paper); }

.post-list { display: flex; flex-direction: column; }
.empty-state { font-family: 'Inter', sans-serif; color: var(--ink-soft); padding: 2rem 0; }
.post-card { border-top: 1px solid var(--line); }
.post-card:last-child { border-bottom: 1px solid var(--line); }
.post-card-hit { display: flex; align-items: flex-start; gap: 0.5rem; }
.post-card-link {
  display: grid; grid-template-columns: 130px 1fr; gap: 1.5rem; width: 100%; text-align: left;
  padding: 1.6rem 0.25rem; border-radius: 6px; transition: background 0.15s ease, transform 0.15s ease;
}
.post-card-link:hover { background: var(--paper-raised); transform: translateX(2px); }
.post-card-admin { padding: 1.6rem 0.5rem 0 0; display: flex; gap: 0.5rem; white-space: nowrap; }
.margin-col {
  font-family: 'Inter', sans-serif; font-size: 0.76rem; color: var(--ink-soft); display: flex;
  flex-wrap: wrap; align-content: flex-start; gap: 0.3rem 0.35rem; padding-top: 0.2rem;
}
.margin-col time { white-space: nowrap; }
.dot { color: var(--line); }
.tag-label { color: var(--accent); text-transform: lowercase; }
.content-col h2 { font-size: 1.35rem; font-weight: 500; margin: 0 0 0.5rem; letter-spacing: -0.005em; }
.content-col p { font-family: 'Inter', sans-serif; font-size: 0.96rem; color: var(--ink-soft); margin: 0 0 0.6rem; max-width: 58ch; }
.read-more { font-family: 'Inter', sans-serif; font-size: 0.8rem; color: var(--accent); }

.newsletter {
  margin-top: 1rem; padding: 1.75rem; border: 1px solid var(--line); border-radius: 10px;
  background: var(--paper-raised); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.25rem;
}
.newsletter-copy h3 { font-size: 1.05rem; margin: 0 0 0.3rem; }
.newsletter-copy p { font-family: 'Inter', sans-serif; font-size: 0.88rem; color: var(--ink-soft); margin: 0; }
.newsletter-thanks { font-family: 'Inter', sans-serif; color: var(--accent); font-size: 0.95rem; margin: 0; }
.newsletter-form { display: flex; gap: 0.6rem; flex-wrap: wrap; }
.newsletter-form input { border-radius: 999px; min-width: 200px; }
.newsletter-form button {
  font-family: 'Inter', sans-serif; font-size: 0.85rem; font-weight: 600; padding: 0.55rem 1.1rem;
  border-radius: 999px; background: var(--ink); color: var(--paper); transition: opacity 0.15s ease;
}
.newsletter-form button:hover { opacity: 0.85; }

.about { margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--line); }
.about h3 { font-size: 1.05rem; margin: 0 0 0.6rem; }
.about p { font-family: 'Inter', sans-serif; color: var(--ink-soft); max-width: 60ch; font-size: 0.94rem; }

.back-link { font-family: 'Inter', sans-serif; font-size: 0.85rem; color: var(--accent); margin-bottom: 2rem; }
.post-meta {
  font-family: 'Inter', sans-serif; font-size: 0.8rem; color: var(--ink-soft); display: flex;
  gap: 0.4rem; align-items: center; margin-bottom: 0.8rem;
}
.post-view article h1 { font-size: clamp(1.9rem, 4.5vw, 2.7rem); line-height: 1.15; font-weight: 500; margin: 0 0 2rem; letter-spacing: -0.01em; }
.post-body p { font-size: 1.08rem; line-height: 1.75; margin: 0 0 1.35rem; max-width: 62ch; }
.post-footer { margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }

.related { margin-top: 3rem; padding-top: 1.75rem; border-top: 1px solid var(--line); }
.related h3 {
  font-family: 'Inter', sans-serif; font-size: 0.78rem; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--ink-soft); margin: 0 0 1rem; font-weight: 600;
}
.related-list { display: flex; flex-direction: column; gap: 0.25rem; }
.related-card { display: flex; align-items: baseline; gap: 0.7rem; text-align: left; padding: 0.7rem 0.5rem; border-radius: 6px; transition: background 0.15s ease; width: 100%; }
.related-card:hover { background: var(--paper-raised); }
.related-date { font-family: 'Inter', sans-serif; font-size: 0.75rem; color: var(--ink-soft); white-space: nowrap; }
.related-title { font-weight: 500; }

.comments { margin-top: 3rem; padding-top: 1.75rem; border-top: 1px solid var(--line); }
.comments h3 { font-size: 1.05rem; margin: 0 0 1.1rem; }
.comment-list { list-style: none; margin: 0 0 1.5rem; padding: 0; display: flex; flex-direction: column; gap: 1rem; }
.comment { padding: 0.9rem 1rem; background: var(--paper-raised); border-radius: 8px; }
.comment-head { display: flex; justify-content: space-between; margin-bottom: 0.35rem; font-family: 'Inter', sans-serif; }
.comment-name { font-weight: 600; font-size: 0.85rem; }
.comment-time { font-size: 0.75rem; color: var(--ink-soft); }
.comment-text { font-family: 'Inter', sans-serif; font-size: 0.92rem; color: var(--ink-soft); margin: 0; line-height: 1.5; }
.comment-form { display: flex; flex-direction: column; gap: 0.6rem; }
.comment-form button {
  align-self: flex-start; font-family: 'Inter', sans-serif; font-size: 0.85rem; font-weight: 600;
  padding: 0.55rem 1.1rem; border-radius: 999px; background: var(--ink); color: var(--paper);
}

.site-footer { text-align: center; padding: 2rem 1rem 3rem; font-family: 'Inter', sans-serif; font-size: 0.78rem; color: var(--ink-soft); }

@media (max-width: 560px) {
  .post-card-link { grid-template-columns: 1fr; gap: 0.5rem; }
  .post-card-hit { flex-direction: column; }
  .site-nav { gap: 1rem; }
  .newsletter { flex-direction: column; align-items: flex-start; }
}

@media (prefers-reduced-motion: reduce) {
  .margins-root * { transition: none !important; }
  [data-reveal] { opacity: 1; transform: none; }
}
`;