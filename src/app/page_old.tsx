"use client";

import { SignedIn, SignedOut, SignInButton, SignUpButton, useUser } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { 
  Play, 
  MessageCircle, 
  FileText, 
  Shield, 
  Zap, 
  BarChart3,
  ChevronRight,
  Youtube,
  CheckCircle
} from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const { isSignedIn, isLoaded } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.push("/dashboard");
    }
  }, [isLoaded, isSignedIn, router]);

  // Show loading state while Clerk is initializing
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-lg flex items-center justify-center mx-auto mb-4">
            <img src="/youtube.svg" alt="" />
          </div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If user is signed in, they'll be redirected by the useEffect
  if (isSignedIn) {
    return null;
  }
  // Show the landing page for non-signed-in users
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="relative z-10 px-4 py-6">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center">
                  <img src="/youtube.svg" alt="" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900">YouTube Console</h1>
              </div>
              <div className="flex items-center space-x-4">
                <SignInButton mode="modal">
                  <Button variant="ghost">Sign In</Button>
                </SignInButton>
                <SignUpButton mode="modal">
                  <Button>Get Started</Button>
                </SignUpButton>
              </div>
            </div>
          </header>

          {/* Hero Section */}
          <section className="relative px-4 py-20">
            <div className="max-w-7xl mx-auto text-center">
              <div className="max-w-4xl mx-auto">
                <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                  Your Complete
                  <span className="text-red-600 block">YouTube Management</span>
                  Dashboard
                </h1>
                <p className="text-xl text-gray-600 mb-12 leading-relaxed">
                  Manage your YouTube videos, engage with comments, and organize your content 
                  with personal notes—all in one powerful, secure platform.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
                  <SignUpButton mode="modal">
                    <Button size="lg" className="text-lg px-8 py-4">
                      Start Free Trial
                      <ChevronRight className="ml-2 w-5 h-5" />
                    </Button>
                  </SignUpButton>
                  <SignInButton mode="modal">
                    <Button variant="outline" size="lg" className="text-lg px-8 py-4">
                      Sign In
                    </Button>
                  </SignInButton>
                </div>

                {/* Hero Image Placeholder */}
                <div className="relative max-w-4xl mx-auto">
                  <div className="bg-white rounded-2xl shadow-2xl p-8 border">
                    <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl h-64 md:h-80 flex items-center justify-center">
                      <div className="text-center">
                        <Youtube className="w-16 h-16 text-red-600 mx-auto mb-4" />
                        <p className="text-gray-500 font-medium">Dashboard Preview</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Features Section */}
          <section className="px-4 py-20 bg-white">
            <div className="max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-4xl font-bold text-gray-900 mb-4">
                  Everything You Need to Manage YouTube
                </h2>
                <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                  Streamline your YouTube workflow with powerful tools designed for content creators, 
                  managers, and YouTube enthusiasts.
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* Video Management */}
                <div className="bg-slate-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center mb-6">
                    <Play className="w-6 h-6 text-red-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Video Management</h3>
                  <p className="text-gray-600 mb-4">
                    Edit video titles, descriptions, and metadata directly from your dashboard. 
                    View detailed analytics and statistics.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Real-time video editing
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Detailed analytics
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Thumbnail management
                    </li>
                  </ul>
                </div>

                {/* Comment Management */}
                <div className="bg-slate-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-6">
                    <MessageCircle className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Comment Management</h3>
                  <p className="text-gray-600 mb-4">
                    Engage with your audience efficiently. View, reply to, and manage all comments 
                    from a centralized interface.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Bulk comment operations
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Reply management
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Comment filtering
                    </li>
                  </ul>
                </div>

                {/* Notes System */}
                <div className="bg-slate-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-6">
                    <FileText className="w-6 h-6 text-green-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Personal Notes</h3>
                  <p className="text-gray-600 mb-4">
                    Keep private notes for each video. Perfect for content planning, 
                    collaboration, and tracking important information.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Private note-taking
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Rich text editing
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Video association
                    </li>
                  </ul>
                </div>

                {/* Security */}
                <div className="bg-slate-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-6">
                    <Shield className="w-6 h-6 text-purple-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Secure Authentication</h3>
                  <p className="text-gray-600 mb-4">
                    Enterprise-grade security with OAuth 2.0 and automatic token refresh. 
                    Your YouTube data stays safe and accessible.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      OAuth 2.0 integration
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Auto token refresh
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Encrypted storage
                    </li>
                  </ul>
                </div>

                {/* Performance */}
                <div className="bg-slate-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mb-6">
                    <Zap className="w-6 h-6 text-orange-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Lightning Fast</h3>
                  <p className="text-gray-600 mb-4">
                    Built with Next.js 15 and optimized for speed. Real-time updates 
                    and seamless user experience across all devices.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Real-time sync
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Mobile responsive
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Offline capabilities
                    </li>
                  </ul>
                </div>

                {/* Analytics */}
                <div className="bg-slate-50 rounded-2xl p-8 hover:shadow-lg transition-shadow">
                  <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center mb-6">
                    <BarChart3 className="w-6 h-6 text-indigo-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Activity Tracking</h3>
                  <p className="text-gray-600 mb-4">
                    Complete audit trail of all your actions. Track changes, 
                    monitor engagement, and analyze your YouTube management patterns.
                  </p>
                  <ul className="space-y-2">
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Detailed event logs
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Activity analytics
                    </li>
                    <li className="flex items-center text-sm text-gray-600">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                      Export capabilities
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="px-4 py-20 bg-gradient-to-r from-blue-600 to-indigo-700">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-4xl font-bold text-white mb-6">
                Ready to Transform Your YouTube Workflow?
              </h2>
              <p className="text-xl text-blue-100 mb-8">
                Join content creators who are already managing their YouTube channels more efficiently.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <SignUpButton mode="modal">
                  <Button size="lg" variant="secondary" className="text-lg px-8 py-4">
                    Start Your Free Trial
                    <ChevronRight className="ml-2 w-5 h-5" />
                  </Button>
                </SignUpButton>
                <SignInButton mode="modal">
                  <Button size="lg" variant="outline" className="text-lg px-8 py-4 border-white text-white hover:bg-white hover:text-blue-600">
                    Sign In
                  </Button>
                </SignInButton>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="bg-gray-900 text-gray-400 py-12 px-4">
            <div className="max-w-7xl mx-auto">
              <div className="flex flex-col md:flex-row justify-between items-center">
                <div className="flex items-center space-x-3 mb-4 md:mb-0">
                  <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
                    <Youtube className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xl font-bold text-white">YouTube Console</span>
                </div>
                <div className="flex space-x-6 text-sm">
                  <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
                  <a href="/terms" className="hover:text-white transition-colors">Terms</a>
                  <a href="mailto:support@youtubeConsole.com" className="hover:text-white transition-colors">Support</a>
                </div>
              </div>
              <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm">
                <p>&copy; 2024 YouTube Console Dashboard. All rights reserved.</p>
              </div>
        </div>
      </footer>
    </div>
  );
}