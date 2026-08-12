"use client";

import { useEffect, useState } from "react";
import AudioPlayer from "react-h5-audio-player";
import "react-h5-audio-player/lib/styles.css";
import { supabase } from "../lib/supabase";
import type { Track } from "../lib/getTracks";

const sampleTracks: Track[] = [
  {
    title: "Qawwali Sample 1",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    title: "Qawwali Sample 2",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    title: "Qawwali Sample 3",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  },
];

type TrackPlayerProps = {
  tracks: Track[];
};

export default function TrackPlayer({ tracks }: TrackPlayerProps) {
  const [timeLabel, setTimeLabel] = useState("");
  const [trackIndex, setTrackIndex] = useState(0);
  const [showQueue, setShowQueue] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [isHydrated, setIsHydrated] = useState(false);

  const activeTracks = tracks.length > 0 ? tracks : sampleTracks;
  const hasLocalTracks = tracks.length > 0;

  const formatTime = (date: Date) =>
    date
      .toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
      .toUpperCase();

  useEffect(() => {
    setIsHydrated(true);
    setTimeLabel(formatTime(new Date()));
    const interval = setInterval(() => setTimeLabel(formatTime(new Date())), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const presenceKey = `client-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
    const channel = supabase.channel("online-users", {
      config: {
        presence: {
          key: presenceKey,
          enabled: true,
        },
      },
    });

    const updateOnlineCount = () => {
      const state = channel.presenceState?.() ?? {};
      const count = Object.values(state).reduce((sum, metas) => sum + ((metas as any)?.length ?? 0), 0);
      setOnlineCount(count);
    };

    channel.on("presence", { event: "sync" }, updateOnlineCount);
    channel.on("presence", { event: "join" }, updateOnlineCount);
    channel.on("presence", { event: "leave" }, updateOnlineCount);

    channel.subscribe((status, err) => {
      if (err) {
        console.error("Supabase presence subscribe error:", err);
        return;
      }
      if (status === "SUBSCRIBED") {
        channel.track({ status: "online" }).catch((trackErr) => {
          console.error("Supabase presence track error:", trackErr);
        });
        updateOnlineCount();
      }
    });

    return () => {
      channel.unsubscribe().catch(() => undefined);
      supabase.removeChannel(channel).catch(() => undefined);
    };
  }, []);

  const handleClickPrevious = () => {
    setTrackIndex((current) => (current === 0 ? activeTracks.length - 1 : current - 1));
  };

  const handleClickNext = () => {
    setTrackIndex((current) => (current === activeTracks.length - 1 ? 0 : current + 1));
  };

  const handleSelectTrack = (index: number) => {
    setTrackIndex(index);
  };

  return (
    <div className="relative flex min-h-screen flex-col flex-1 items-center justify-center bg-transparent font-sans dark:bg-transparent">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-3 py-2 sm:px-6 sm:py-3 md:px-10 md:py-4 text-xs sm:text-sm font-medium text-white/95 shadow-lg shadow-black/20">
        <div className="pointer-events-auto rounded-full bg-black/70 px-2 py-1 sm:px-3 sm:py-1 backdrop-blur-sm text-white text-xs sm:text-sm">
          {isHydrated ? (timeLabel || "--:--") : "--:--"}
        </div>
        <div className="pointer-events-auto rounded-full bg-black/70 px-2 py-1 sm:px-3 sm:py-1 backdrop-blur-sm text-white flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
          <span className="inline-flex h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-emerald-400" />
          <span className="hidden sm:inline">{isHydrated ? onlineCount : 1} online</span>
          <span className="sm:hidden">{isHydrated ? onlineCount : 1}</span>
        </div>
        <a
          href="https://open.spotify.com/playlist/3IUI7Byp8SnuA78Z5rn6fQ?si=1f79a7a062174a50"
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto hover:scale-110 transition duration-200"
          title="Open on Spotify"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 496 512" className="h-6 w-6 sm:h-8 sm:w-8">
            <path fill="#1ed760" d="M248 8C111.1 8 0 119.1 0 256s111.1 248 248 248 248-111.1 248-248S384.9 8 248 8Z"/>
            <path fill="white" d="M406.6 231.1c-5.2 0-8.4-1.3-12.9-3.9-71.2-42.5-198.5-52.7-280.9-29.7-3.6 1-8.1 2.6-12.9 2.6-13.2 0-23.3-10.3-23.3-23.6 0-13.6 8.4-21.3 17.4-23.9 35.2-10.3 74.6-15.2 117.5-15.2 73 0 149.5 15.2 205.4 47.8 7.8 4.5 12.9 10.7 12.9 22.6 0 13.6-11 23.3-23.2 23.3zm-31 76.2c-5.2 0-8.7-2.3-12.3-4.2-62.5-37-155.7-51.9-238.6-29.4-4.8 1.3-7.4 2.6-11.9 2.6-10.7 0-19.4-8.7-19.4-19.4s5.2-17.8 15.5-20.7c27.8-7.8 56.2-13.6 97.8-13.6 64.9 0 127.6 16.1 177 45.5 8.1 4.8 11.3 11 11.3 19.7-.1 10.8-8.5 19.5-19.4 19.5zm-26.9 65.6c-4.2 0-6.8-1.3-10.7-3.6-62.4-37.6-135-39.2-206.7-24.5-3.9 1-9 2.6-11.9 2.6-9.7 0-15.8-7.7-15.8-15.8 0-10.3 6.1-15.2 13.6-16.8 81.9-18.1 165.6-16.5 237 26.2 6.1 3.9 9.7 7.4 9.7 16.5s-7.1 15.4-15.2 15.4z"/>
          </svg>
        </a>
      </header>

      {isHydrated && (
      <div
        className="pointer-events-auto fixed left-0 right-0 z-20 mx-auto w-full max-w-2xl sm:max-w-3xl md:max-w-4xl px-3 sm:px-6"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))", paddingBottom: "1rem" }}
      >
        <div className="rounded-2xl sm:rounded-3xl bg-black/55 p-3 sm:p-4 backdrop-blur-2xl shadow-2xl shadow-black/50 ring-1 ring-white/10">
          <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 rounded-2xl sm:rounded-3xl border border-white/10 bg-white/5 p-2 sm:p-3 text-white/90 shadow-inner shadow-black/20">
            <div>
              <div className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-emerald-200">Queue</div>
              <div className="text-xs text-white/60">
                {activeTracks.length} {hasLocalTracks ? "local" : "sample"} tracks
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowQueue((open) => !open)}
              className="rounded-full border border-white/10 bg-black/60 px-3 py-1 sm:px-4 sm:py-2 text-xs sm:text-sm font-semibold text-white transition hover:border-white/20 hover:bg-white/10 active:bg-white/20"
            >
              {showQueue ? "Hide" : "Show"}
            </button>
          </div>

          {showQueue ? (
            <div className="mb-3 sm:mb-4 rounded-2xl sm:rounded-3xl border border-white/10 bg-white/5 p-2 sm:p-3 text-white/90 shadow-inner shadow-black/20">
              <div className="max-h-40 sm:max-h-56 overflow-y-auto pr-1.5 text-xs sm:text-sm">
                <div className="space-y-3">
                  {activeTracks.map((track, index) => (
                    <button
                      key={`${track.title}-${track.src}`}
                      type="button"
                      onClick={() => handleSelectTrack(index)}
                      className={`flex w-full items-center justify-between rounded-2xl sm:rounded-3xl border px-3 sm:px-4 py-2 sm:py-3 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-emerald-300 active:bg-white/15 ${
                        trackIndex === index
                          ? "border-emerald-400 bg-emerald-400/15 text-emerald-200"
                          : "border-white/10 bg-white/5 text-white/80 hover:border-white/20 hover:bg-white/10"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-semibold truncate">{track.title}</div>
                        <div className="text-xs text-white/60">#{index + 1}</div>
                      </div>
                      <span
                        className={`ml-2 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-xs font-bold flex-shrink-0 ${
                          trackIndex === index ? "bg-emerald-400/20 text-emerald-100" : "bg-white/10 text-white/60"
                        }`}
                      >
                        {trackIndex === index ? "▶" : index + 1}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl sm:rounded-3xl bg-black/70 p-2 sm:p-3 text-white/95 shadow-lg shadow-black/25">
            <div className="mb-2 text-xs sm:text-sm font-semibold text-center text-emerald-200 truncate">
              <span className="hidden sm:inline">Now playing: </span>{activeTracks[trackIndex].title}
            </div>
            <AudioPlayer
              className="rhap_container"
              autoPlayAfterSrcChange={false}
              src={activeTracks[trackIndex].src}
              onClickPrevious={handleClickPrevious}
              onClickNext={handleClickNext}
              onEnded={handleClickNext}
              showSkipControls
              header="Qawali Audio Player"
              customAdditionalControls={[]}
            />
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
