"use client";

import { useState, useEffect } from "react";
import { useUser,UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import VideoManager from "@/components/VideoManager";
import YouTubeConnector from "@/components/YouTubeConnector";

export default function Dashboard() {
  const { user } = useUser();
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<string>("");

  useEffect(() => {
    checkYouTubeConnection();
  }, []);

  const checkYouTubeConnection = async () => {
    try {
      const response = await fetch("/api/auth/google/status");
      if (response.ok) {
        const data = await response.json();
        setIsConnected(data.connected);
      } else {
        setIsConnected(false);
      }
    } catch (error) {
      console.error("Error checking YouTube connection:", error);
      setIsConnected(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Skeleton className="h-8 w-48 mx-auto mb-4" />
          <Skeleton className="h-4 w-64 mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                YouTube Companion Dashboard
              </h1>
              <p className="text-sm text-gray-600">
                Welcome back, {user.firstName || user.emailAddresses[0]?.emailAddress}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              {isConnected === false && <YouTubeConnector />}
              {isConnected && (
                <span className="text-sm text-green-600 font-medium">
                  ✓ YouTube Connected
                </span>
              )}
              <UserButton/>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isConnected === null && (
          <div className="text-center py-12">
            <Skeleton className="h-8 w-64 mx-auto mb-4" />
            <Skeleton className="h-4 w-48 mx-auto" />
          </div>
        )}

        {isConnected === false && (
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Connect Your YouTube Account
              </h2>
              <p className="text-gray-600 mb-6">
                To get started, please connect your YouTube account to manage your videos, comments, and notes.
              </p>
              <YouTubeConnector />
            </div>
          </div>
        )}

        {isConnected && (
          <div className="space-y-8">
            {/* Video ID Input */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Select Video to Manage
              </h2>
              <div className="flex space-x-4">
                <input
                  type="text"
                  placeholder="Enter YouTube Video ID (e.g., dQw4w9WgXcQ)"
                  value={selectedVideo}
                  onChange={(e) => setSelectedVideo(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <Button
                  onClick={() => {
                    if (selectedVideo.trim()) {
                      // Force refresh of video manager
                      window.location.hash = selectedVideo;
                    }
                  }}
                  disabled={!selectedVideo.trim()}
                >
                  Load Video
                </Button>
              </div>
              <p className="text-sm text-gray-500 mt-2">
                You can find the video ID in the URL: youtube.com/watch?v=<strong>VIDEO_ID</strong>
              </p>
            </div>

            {/* Video Manager */}
            {selectedVideo.trim() && (
              <VideoManager videoId={selectedVideo.trim()} />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
