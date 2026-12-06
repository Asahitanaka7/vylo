import React, { useState, useRef } from "react";
import { Heart, MessageCircle, Plus, X, ImagePlus, Send } from "lucide-react";

// ---- Design tokens ----
// bg: #12232A (ink navy)  |  card: #17303A  |  accent: #E8A33D (warm gold)
// text: #F2EAD9 (cream)   |  muted: #8FA3AA
// display face: Fraunces-esque via serif stack, ui face: Inter-esque via sans stack

const seedPosts = [
  {
    id: 1,
    user: "maya.codes",
    caption: "First light through the studio window. Testing the new 35mm.",
    likes: 42,
    liked: false,
    comments: [{ user: "arjun", text: "the shadows on this 😍" }],
    img: "linear-gradient(135deg, #3a5a63 0%, #12232A 70%)",
  },
  {
    id: 2,
    user: "arjun.builds",
    caption: "Shipped the color grade pass today. Small wins.",
    likes: 18,
    liked: false,
    comments: [],
    img: "linear-gradient(135deg, #E8A33D 0%, #7a4a1f 80%)",
  },
];

function timeAgo() {
  return "now";
}

export default function FrameMVP() {
  const [posts, setPosts] = useState(seedPosts);
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftImg, setDraftImg] = useState(null);
  const [draftCaption, setDraftCaption] = useState("");
  const [openComments, setOpenComments] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const fileRef = useRef(null);

  const toggleLike = (id) => {
    setPosts((p) =>
      p.map((post) =>
        post.id === id
          ? { ...post, liked: !post.liked, likes: post.liked ? post.likes - 1 : post.likes + 1 }
          : post
      )
    );
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setDraftImg(url);
  };

  const publish = () => {
    if (!draftImg && !draftCaption.trim()) return;
    const newPost = {
      id: Date.now(),
      user: "you",
      caption: draftCaption.trim(),
      likes: 0,
      liked: false,
      comments: [],
      img: draftImg,
      isPhoto: !!draftImg,
    };
    setPosts((p) => [newPost, ...p]);
    setDraftImg(null);
    setDraftCaption("");
    setComposerOpen(false);
  };

  const addComment = (id) => {
    if (!commentDraft.trim()) return;
    setPosts((p) =>
      p.map((post) =>
        post.id === id
          ? { ...post, comments: [...post.comments, { user: "you", text: commentDraft.trim() }] }
          : post
      )
    );
    setCommentDraft("");
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0D1B21",
        display: "flex",
        justifyContent: "center",
        fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
        padding: "24px 12px",
      }}
    >
      {/* Phone frame */}
      <div
        style={{
          width: 390,
          maxWidth: "100%",
          background: "#12232A",
          borderRadius: 36,
          border: "1px solid #24404B",
          overflow: "hidden",
          boxShadow: "0 30px 60px -20px rgba(0,0,0,0.6)",
          position: "relative",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "22px 20px 16px",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            borderBottom: "1px solid #1D3640",
          }}
        >
          <div
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontSize: 24,
              fontWeight: 700,
              color: "#F2EAD9",
              letterSpacing: "-0.02em",
            }}
          >
            frame
          </div>
          <div style={{ fontSize: 11, color: "#8FA3AA", letterSpacing: "0.08em" }}>
            MVP · CORE LOOP
          </div>
        </div>

        {/* Feed */}
        <div style={{ height: 620, overflowY: "auto", paddingBottom: 90 }}>
          {posts.length === 0 && (
            <div style={{ padding: 40, textAlign: "center", color: "#8FA3AA", fontSize: 14 }}>
              No posts yet. Tap + to post the first one.
            </div>
          )}
          {posts.map((post) => (
            <div key={post.id} style={{ borderBottom: "1px solid #1D3640", paddingBottom: 14 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "14px 16px 10px",
                }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    background: post.user === "you" ? "#E8A33D" : "#3a5a63",
                    flexShrink: 0,
                  }}
                />
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#F2EAD9" }}>{post.user}</div>
                <div style={{ fontSize: 11, color: "#5F7580", marginLeft: "auto" }}>{timeAgo()}</div>
              </div>

              {post.img && (
                <div
                  style={{
                    width: "100%",
                    aspectRatio: "1 / 1",
                    background: post.isPhoto ? undefined : post.img,
                    backgroundImage: post.isPhoto ? `url(${post.img})` : undefined,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                />
              )}

              <div style={{ padding: "10px 16px 0", display: "flex", gap: 16 }}>
                <button
                  onClick={() => toggleLike(post.id)}
                  style={{
                    background: "none",
                    border: "none",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <Heart
                    size={20}
                    color={post.liked ? "#E8A33D" : "#8FA3AA"}
                    fill={post.liked ? "#E8A33D" : "none"}
                  />
                  <span style={{ fontSize: 13, color: "#B9C4C9" }}>{post.likes}</span>
                </button>
                <button
                  onClick={() => setOpenComments(openComments === post.id ? null : post.id)}
                  style={{
                    background: "none",
                    border: "none",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  <MessageCircle size={19} color="#8FA3AA" />
                  <span style={{ fontSize: 13, color: "#B9C4C9" }}>{post.comments.length}</span>
                </button>
              </div>

              {post.caption && (
                <div style={{ padding: "8px 16px 0", fontSize: 13.5, color: "#DCE4E6", lineHeight: 1.4 }}>
                  <span style={{ fontWeight: 600, marginRight: 6 }}>{post.user}</span>
                  {post.caption}
                </div>
              )}

              {openComments === post.id && (
                <div style={{ padding: "10px 16px 0" }}>
                  {post.comments.map((c, i) => (
                    <div key={i} style={{ fontSize: 12.5, color: "#B9C4C9", marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: "#DCE4E6" }}>{c.user}</span> {c.text}
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                    <input
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addComment(post.id)}
                      placeholder="Add a comment"
                      style={{
                        flex: 1,
                        background: "#0D1B21",
                        border: "1px solid #24404B",
                        borderRadius: 8,
                        padding: "6px 10px",
                        fontSize: 12.5,
                        color: "#F2EAD9",
                        outline: "none",
                      }}
                    />
                    <button
                      onClick={() => addComment(post.id)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: "#E8A33D",
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      <Send size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Floating compose button */}
        <button
          onClick={() => setComposerOpen(true)}
          aria-label="New post"
          style={{
            position: "absolute",
            right: 18,
            bottom: 26,
            width: 52,
            height: 52,
            borderRadius: "50%",
            background: "#E8A33D",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 8px 20px rgba(232,163,61,0.4)",
          }}
        >
          <Plus size={24} color="#12232A" strokeWidth={2.5} />
        </button>

        {/* Composer overlay */}
        {composerOpen && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "#12232A",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "20px 16px",
                borderBottom: "1px solid #1D3640",
              }}
            >
              <button
                onClick={() => {
                  setComposerOpen(false);
                  setDraftImg(null);
                  setDraftCaption("");
                }}
                style={{ background: "none", border: "none", cursor: "pointer" }}
              >
                <X size={20} color="#B9C4C9" />
              </button>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#F2EAD9" }}>New post</div>
              <button
                onClick={publish}
                disabled={!draftImg && !draftCaption.trim()}
                style={{
                  background: "none",
                  border: "none",
                  cursor: draftImg || draftCaption.trim() ? "pointer" : "default",
                  color: draftImg || draftCaption.trim() ? "#E8A33D" : "#4A5F67",
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
              >
                Post
              </button>
            </div>

            <div style={{ padding: 16, flex: 1, overflowY: "auto" }}>
              <input
                type="file"
                accept="image/*"
                ref={fileRef}
                onChange={handleFile}
                style={{ display: "none" }}
              />
              {draftImg ? (
                <div
                  onClick={() => fileRef.current?.click()}
                  style={{
                    width: "100%",
                    aspectRatio: "1 / 1",
                    borderRadius: 14,
                    backgroundImage: `url(${draftImg})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    cursor: "pointer",
                  }}
                />
              ) : (
                <div
                  onClick={() => fileRef.current?.click()}
                  style={{
                    width: "100%",
                    aspectRatio: "1 / 1",
                    borderRadius: 14,
                    border: "1.5px dashed #24404B",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    cursor: "pointer",
                    color: "#5F7580",
                  }}
                >
                  <ImagePlus size={28} />
                  <span style={{ fontSize: 12.5 }}>Tap to add a photo</span>
                </div>
              )}

              <textarea
                value={draftCaption}
                onChange={(e) => setDraftCaption(e.target.value)}
                placeholder="Write a caption..."
                rows={3}
                style={{
                  width: "100%",
                  marginTop: 14,
                  background: "#0D1B21",
                  border: "1px solid #24404B",
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 13.5,
                  color: "#F2EAD9",
                  outline: "none",
                  resize: "none",
                  fontFamily: "inherit",
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
