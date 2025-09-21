"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function YouTubeConnector() {
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const response = await fetch("/api/auth/google/url");
      const data = await response.json();
      console.log(data);
      
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        console.log("Failed to get authorization URL");
        setIsConnecting(false);
      }
    } catch (error) {
      console.error("Error connecting to YouTube:", error);
      setIsConnecting(false);
    }
  };

  return (
    <Button 
      onClick={handleConnect} 
      disabled={isConnecting}
      className="bg-red-600 hover:bg-red-700 text-white"
    >
      {isConnecting ? "Connecting..." : "Connect YouTube"}
    </Button>
  );
}
