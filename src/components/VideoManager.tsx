"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {ThumbsUp,ThumbsDown,MessageSquareReply,Trash} from "lucide-react"
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

interface VideoManagerProps {
  videoId: string;
}

interface Video {
  id: string;
  title: string;
  description: string;
  thumbnails: any;
  publishedAt: string;
  viewCount: string;
  likeCount: string;
  commentCount: string;
}

interface Comment {
  id: string;
  text: string;
  author: string;
  authorProfileImage: string;
  publishedAt: string;
  likeCount: number;
  replyCount: number;
  replies: Comment[];
}

interface Note {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

interface Event {
  id: string;
  action: string;
  metadata: any;
  createdAt: string;
}

export default function VideoManager({ videoId }: VideoManagerProps) {
  const [video, setVideo] = useState<Video | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsReconnection, setNeedsReconnection] = useState(false);
  const [activeTab, setActiveTab] = useState<"details" | "comments" | "notes" | "events">("details");

  // Edit states
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newComment, setNewComment] = useState("");
  const [newNote, setNewNote] = useState("");
  
  // Reply states
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [loadingReplies, setLoadingReplies] = useState<Set<string>>(new Set());
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (videoId) {
      fetchVideoData();
    }
  }, [videoId]);

  const fetchVideoData = async () => {
    setLoading(true);
    setError(null);
    setNeedsReconnection(false);
    
    try {
      const [videoRes, commentsRes, notesRes, eventsRes] = await Promise.all([
        fetch(`/api/video/${videoId}`),
        fetch(`/api/video/${videoId}/comments`),
        fetch(`/api/video/${videoId}/notes`),
        fetch(`/api/events?videoId=${videoId}`),
      ]);

      if (videoRes.ok) {
        const videoData = await videoRes.json();
        setVideo(videoData);
        setNewTitle(videoData.title);
        setNewDescription(videoData.description);
      } else {
        const errorData = await videoRes.json();
        console.error("Video fetch error:", errorData);
        
        if (errorData.needsReconnection) {
          setNeedsReconnection(true);
          setError("Your YouTube connection has expired. Please reconnect your YouTube account.");
        } else if (videoRes.status === 403) {
          setError("YouTube account not connected. Please connect your YouTube account first.");
        } else if (videoRes.status === 404) {
          setError("Video not found. Please check the video ID and try again.");
        } else {
          setError(errorData.message || "Failed to fetch video data.");
        }
        return;
      }

      if (commentsRes.ok) {
        const commentsData = await commentsRes.json();
        setComments(commentsData.comments);
        console.log(commentsData.comments);
        
      } else {
        const commentsErrorData = await commentsRes.json();
        console.error("Comments fetch error:", commentsErrorData);
        // Don't show comments error if we already have a main error
        if (!error && commentsErrorData.needsReconnection) {
          setNeedsReconnection(true);
          setError("Your YouTube connection has expired. Please reconnect your YouTube account.");
        }
      }

      if (notesRes.ok) {
        const notesData = await notesRes.json();
        setNotes(notesData.notes);
      }

      if (eventsRes.ok) {
        const eventsData = await eventsRes.json();
        setEvents(eventsData.events);
      }
    } catch (error) {
      console.error("Error fetching video data:", error);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updateVideo = async (title?: string, description?: string) => {
    try {
      const response = await fetch(`/api/video/${videoId}/edit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });

      if (response.ok) {
        await fetchVideoData();
        setEditingTitle(false);
        setEditingDescription(false);
      }
    } catch (error) {
      console.error("Error updating video:", error);
    }
  };

  const postComment = async () => {
    if (!newComment.trim()) return;

    try {
      const response = await fetch(`/api/video/${videoId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: newComment }),
      });

      if (response.ok) {
        setNewComment("");
        fetchVideoData();
      }
    } catch (error) {
      console.error("Error posting comment:", error);
    }
  };

  const likeComment = async (comment: Comment): Promise<void> => {
    console.log("liking ",comment);
    
  }

  const disLikeComment = async (comment: Comment): Promise<void> => {
    console.log("disliking ", comment);
  }

  const replyComment = async (comment: Comment): Promise<void> => {
    setReplyingTo(comment.id);
  }

  const submitReply = async (parentId: string): Promise<void> => {
    if (!replyText.trim()) return;

    try {
      const response = await fetch(`/api/video/${videoId}/comments`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: replyText, parentId }),
      });

      if (response.ok) {
        toast.success("Reply posted successfully!");
        setReplyText("");
        setReplyingTo(null);
        
        // First update the reply count in the parent comment
        setComments(prevComments => 
          prevComments.map(comment => 
            comment.id === parentId 
              ? { ...comment, replyCount: comment.replyCount + 1 }
              : comment
          )
        );
        
        // Then refresh the specific comment's replies
        await fetchReplies(parentId);
        
        // Optionally refresh video data to get updated comment counts, but do it after a delay
        setTimeout(() => {
          fetchVideoData();
        }, 1000);
      } else {
        const errorData = await response.json();
        console.error("Reply error response:", errorData);
        toast.error(`Failed to post reply: ${errorData.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error("Error replying to comment:", error);
      toast.error("An error occurred while posting the reply");
    }
  }

  const fetchReplies = async (commentId: string) => {
    if (loadingReplies.has(commentId)) return;
    
    setLoadingReplies(prev => new Set([...prev, commentId]));
    
    try {
      const response = await fetch(`/api/video/${videoId}/comments?parentId=${commentId}`);
      if (response.ok) {
        const data = await response.json();
        // Update the specific comment with its replies
        setComments(prevComments => 
          prevComments.map(comment => 
            comment.id === commentId 
              ? { ...comment, replies: data.replies || [] }
              : comment
          )
        );
        setExpandedComments(prev => new Set([...prev, commentId]));
      }
    } catch (error) {
      console.error("Error fetching replies:", error);
      toast.error("Failed to load replies");
    } finally {
      setLoadingReplies(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    }
  };

  const toggleReplies = (commentId: string) => {
    if (expandedComments.has(commentId)) {
      // Collapse replies
      setExpandedComments(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    } else {
      // Expand replies - fetch if not already loaded
      const comment = comments.find(c => c.id === commentId);
      if (comment && comment.replyCount > 0) {
        if (comment.replies.length === 0) {
          // Fetch replies if not loaded
          fetchReplies(commentId);
        } else {
          // Just expand if replies are already loaded
          setExpandedComments(prev => new Set([...prev, commentId]));
        }
      }
    }
  };

  const cancelReply = () => {
    setReplyingTo(null);
    setReplyText("");
  };

  const trash = async (comment: Comment, parentCommentId?: string): Promise<void> => {
    const id = comment.id;
    console.log("deleting comment: ", id);
    
    try {
      const response = await fetch(`/api/video/${videoId}/comments`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId: id }),
      });

      console.log("Delete response status:", response.status);
      console.log("Delete response ok:", response.ok);

      if (response.ok) {
        toast.success("Comment deleted successfully!");
        
        // If this is a reply (has parentCommentId), update the parent's reply count
        if (parentCommentId) {
          setComments(prevComments => 
            prevComments.map(parentComment => {
              if (parentComment.id === parentCommentId) {
                const newReplyCount = Math.max(0, parentComment.replyCount - 1);
                const updatedReplies = parentComment.replies.filter(reply => reply.id !== id);
                
                // If no more replies, collapse the replies section
                if (newReplyCount === 0) {
                  setExpandedComments(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(parentCommentId);
                    return newSet;
                  });
                }
                
                return { 
                  ...parentComment, 
                  replyCount: newReplyCount,
                  replies: updatedReplies
                };
              }
              return parentComment;
            })
          );
        } else {
          // If this is a top-level comment, just refresh all data
          fetchVideoData();
        }
      } else {
        const errorData = await response.json();
        console.error("Delete error response:", errorData);
        toast.error(`Failed to delete comment: ${errorData.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast.error("An error occurred while deleting the comment");
    }
  }

  const createNote = async () => {
    if (!newNote.trim()) return;

    try {
      const response = await fetch(`/api/video/${videoId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newNote }),
      });

      if (response.ok) {
        setNewNote("");
        fetchVideoData();
      }
    } catch (error) {
      console.error("Error creating note:", error);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-red-900 mb-2">
            {needsReconnection ? "YouTube Connection Expired" : "Error Loading Video"}
          </h3>
          <p className="text-red-700 mb-4">{error}</p>
          {needsReconnection ? (
            <div className="space-y-2">
              <p className="text-sm text-red-600">
                Your YouTube access token has expired. You need to reconnect your account.
              </p>
              <Button 
                onClick={async () => {
                  try {
                    const response = await fetch('/api/auth/google/url');
                    const data = await response.json();
                    if (data.url) {
                      window.location.href = data.url;
                    }
                  } catch (error) {
                    console.error('Error getting auth URL:', error);
                  }
                }}
                className="bg-red-600 hover:bg-red-700"
              >
                Reconnect YouTube Account
              </Button>
            </div>
          ) : (
            <Button onClick={fetchVideoData} variant="outline">
              Try Again
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="text-center py-8">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Video not found</h3>
        <p className="text-gray-600">Please check the video ID and try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Video Info */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start space-x-4">
          {video.thumbnails?.medium && (
            <img 
              src={video.thumbnails.medium.url} 
              alt={video.title}
              className="w-32 h-24 object-cover rounded"
            />
          )}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-semibold text-gray-900">{video.title}</h2>
              <div className="flex space-x-2 text-sm text-gray-500">
                <span>{video.viewCount} views</span>
                <span>•</span>
                <span>{video.likeCount} likes</span>
                <span>•</span>
                <span>{video.commentCount} comments</span>
              </div>
            </div>
            <p className="text-gray-600 text-sm">
              Published on {new Date(video.publishedAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {["details", "comments", "notes", "events"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === "details" && (
            <div className="space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title
                </label>
                {editingTitle ? (
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                    />
                    <Button onClick={() => updateVideo(newTitle)}>Save</Button>
                    <Button variant="outline" onClick={() => setEditingTitle(false)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <p className="text-gray-900">{video.title}</p>
                    <Button variant="outline" onClick={() => setEditingTitle(true)}>
                      Edit
                    </Button>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                {editingDescription ? (
                  <div className="space-y-2">
                    <textarea
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      rows={6}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                    <div className="flex space-x-2">
                      <Button onClick={() => updateVideo(undefined, newDescription)}>
                        Save
                      </Button>
                      <Button variant="outline" onClick={() => setEditingDescription(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-gray-900 whitespace-pre-wrap mb-2">
                      {video.description || "No description"}
                    </p>
                    <Button variant="outline" onClick={() => setEditingDescription(true)}>
                      Edit Description
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "comments" && (
            <div className="space-y-4">
              {/* Post new comment */}
              <div className="border-b pb-4">
                <h3 className="font-medium text-gray-900 mb-2">Post a Comment</h3>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md"
                  />
                  <Button onClick={postComment} disabled={!newComment.trim()}>
                    Post
                  </Button>
                </div>
              </div>

              {/* Comments list */}
              <div className="space-y-4">
                {comments.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No comments yet</p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="border-b pb-4">
                      <div className="flex items-start space-x-3">
                        <img 
                          src={comment.authorProfileImage} 
                          alt={comment.author}
                          className="w-8 h-8 rounded-full"
                        />
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-sm">{comment.author}</span>
                            <span className="text-xs text-gray-500">
                              {new Date(comment.publishedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-gray-900 mt-1">{comment.text}</p>
                          <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                            <span>{comment.likeCount} likes</span>
                            {comment.replyCount > 0 ? (
                              <button 
                                onClick={() => toggleReplies(comment.id)}
                                className="text-blue-600 hover:text-blue-800 font-medium"
                              >
                                {loadingReplies.has(comment.id) ? (
                                  "Loading replies..."
                                ) : expandedComments.has(comment.id) ? (
                                  `Hide ${comment.replyCount} ${comment.replyCount === 1 ? 'reply' : 'replies'}`
                                ) : (
                                  `Show ${comment.replyCount} ${comment.replyCount === 1 ? 'reply' : 'replies'}`
                                )}
                              </button>
                            ) : (
                              <span>No replies</span>
                            )}
                            <span onClick={() => replyComment(comment)}><MessageSquareReply className="h-5 w-5 cursor-pointer hover:text-green-600"/></span>
                            <span onClick={() => trash(comment)}><Trash className="h-5 w-5 cursor-pointer hover:text-red-600"/></span>
                          </div>
                          
                          {/* Reply input form */}
                          {replyingTo === comment.id && (
                            <div className="mt-3 pl-4 border-l-2 border-gray-200">
                              <div className="flex space-x-2">
                                <input
                                  type="text"
                                  placeholder={`Reply to ${comment.author}...`}
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md"
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter') {
                                      submitReply(comment.id);
                                    }
                                  }}
                                />
                                <Button 
                                  size="sm" 
                                  onClick={() => submitReply(comment.id)} 
                                  disabled={!replyText.trim()}
                                >
                                  Reply
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  onClick={cancelReply}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                          
                          {/* Existing replies */}
                          {expandedComments.has(comment.id) && comment.replies && comment.replies.length > 0 && (
                            <div className="mt-3 pl-4 border-l-2 border-gray-200 space-y-3">
                              {comment.replies.map((reply) => (
                                <div key={reply.id} className="flex items-start space-x-3">
                                  <img 
                                    src={reply.authorProfileImage} 
                                    alt={reply.author}
                                    className="w-6 h-6 rounded-full"
                                  />
                                  <div className="flex-1">
                                    <div className="flex items-center space-x-2">
                                      <span className="font-medium text-sm">{reply.author}</span>
                                      <span className="text-xs text-gray-500">
                                        {new Date(reply.publishedAt).toLocaleDateString()}
                                      </span>
                                    </div>
                                    <p className="text-gray-900 text-sm mt-1">{reply.text}</p>
                                    <div className="flex items-center space-x-3 mt-1 text-xs text-gray-500">
                                      <span>{reply.likeCount} likes</span>
                                      <span onClick={() => trash(reply, comment.id)}><Trash className="h-4 w-4 cursor-pointer hover:text-red-600"/></span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "notes" && (
            <div className="space-y-4">
              {/* Create new note */}
              <div className="border-b pb-4">
                <h3 className="font-medium text-gray-900 mb-2">Add a Note</h3>
                <div className="space-y-2">
                  <textarea
                    placeholder="Write your note..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                  <Button onClick={createNote} disabled={!newNote.trim()}>
                    Save Note
                  </Button>
                </div>
              </div>

              {/* Notes list */}
              <div className="space-y-3">
                {notes.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No notes yet</p>
                ) : (
                  notes.map((note) => (
                    <div key={note.id} className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-gray-900">{note.content}</p>
                      <p className="text-xs text-gray-500 mt-2">
                        Created: {new Date(note.createdAt).toLocaleString()}
                        {note.updatedAt !== note.createdAt && (
                          <span> • Updated: {new Date(note.updatedAt).toLocaleString()}</span>
                        )}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "events" && (
            <div className="space-y-3">
              <h3 className="font-medium text-gray-900">Activity Log</h3>
              {events.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No activity yet</p>
              ) : (
                <div className="space-y-2">
                  {events.map((event) => (
                    <div key={event.id} className="flex items-center justify-between py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-900">
                        {event.action.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(event.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <ToastContainer 
      position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </div>
  );
}
