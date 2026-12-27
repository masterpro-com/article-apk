import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';

const MediaPlayerContext = createContext(null);

function isYouTubeUrl(url) {
  return /(?:youtube\.com|youtu\.be)/i.test(String(url || ''));
}

export function MediaPlayerProvider({ children }) {
  const audioRef = useRef(null);
  const videoRef = useRef(null);

  const [activeItem, setActiveItem] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMutedState] = useState(false);
  const [rate, setRateState] = useState(1);
  const [pipSupported, setPipSupported] = useState(false);

  const isVideo = activeItem?.media_type === 'video' && !isYouTubeUrl(activeItem?.media_url);
  const isAudio = activeItem && !isVideo && activeItem.media_type !== 'pdf' && !isYouTubeUrl(activeItem.media_url);

  const getActiveEl = useCallback(() => {
    if (isVideo) return videoRef.current;
    if (isAudio) return audioRef.current;
    return null;
  }, [isVideo, isAudio]);

  useEffect(() => {
    setPipSupported(typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled));
  }, []);

  const syncMediaSession = useCallback((item) => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !item) return;
    try {
      const artwork = item.poster_url
        ? [{ src: item.poster_url, sizes: '512x512', type: 'image/jpeg' }]
        : [];
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: item.title || 'Article Media',
        artist: item.author_name || 'Article',
        album: item.playlist_title || 'Article Media',
        artwork,
      });
    } catch {
      // ignore unsupported MediaMetadata
    }
  }, []);

  const playItem = useCallback((item, startTime = 0, autoPlay = true) => {
    if (!item || !item.media_url || item.media_type === 'pdf' || isYouTubeUrl(item.media_url)) {
      return;
    }
    const same = activeItem && Number(activeItem.id) === Number(item.id);
    setActiveItem(item);
    syncMediaSession(item);

    if (!same) {
      setCurrentTime(startTime || 0);
      setDuration(0);
      setPlaying(autoPlay);
      setTimeout(() => {
        const el = item.media_type === 'video' ? videoRef.current : audioRef.current;
        if (!el) return;
        if (startTime > 0) {
          try { el.currentTime = startTime; } catch {}
        }
        el.playbackRate = rate;
        el.muted = muted;
        if (autoPlay) el.play().catch(() => setPlaying(false));
      }, 60);
    } else if (autoPlay) {
      const el = item.media_type === 'video' ? videoRef.current : audioRef.current;
      el?.play().catch(() => {});
    }
  }, [activeItem, muted, rate, syncMediaSession]);

  const togglePlay = useCallback(() => {
    const el = getActiveEl();
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }, [getActiveEl]);

  const seek = useCallback((time) => {
    const el = getActiveEl();
    const t = Math.max(0, Number(time) || 0);
    setCurrentTime(t);
    if (el) {
      try { el.currentTime = t; } catch {}
    }
  }, [getActiveEl]);

  const skip = useCallback((delta) => {
    const el = getActiveEl();
    if (!el) return;
    const next = Math.max(0, Math.min(el.duration || duration || 0, (el.currentTime || 0) + delta));
    el.currentTime = next;
    setCurrentTime(next);
  }, [getActiveEl, duration]);

  const setMuted = useCallback((m) => {
    setMutedState(Boolean(m));
    if (audioRef.current) audioRef.current.muted = Boolean(m);
    if (videoRef.current) videoRef.current.muted = Boolean(m);
  }, []);

  const setRate = useCallback((r) => {
    const next = Number(r) || 1;
    setRateState(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
    if (videoRef.current) videoRef.current.playbackRate = next;
  }, []);

  const openPiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !document.pictureInPictureEnabled) return false;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const closePlayer = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture?.().catch(() => {});
    }
    setActiveItem(null);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  // Wire OS Lock Screen / Notification Panel controls (Media Session API)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !activeItem) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => getActiveEl()?.play().catch(() => {}));
      ms.setActionHandler('pause', () => getActiveEl()?.pause());
      ms.setActionHandler('seekbackward', (details) => skip(-(details?.seekOffset || 10)));
      ms.setActionHandler('seekforward', (details) => skip(details?.seekOffset || 10));
      ms.setActionHandler('seekto', (details) => {
        if (details?.seekTime != null) seek(details.seekTime);
      });
    } catch {
      // ignore unsupported action handlers
    }
    return () => {
      try {
        ms.setActionHandler('play', null);
        ms.setActionHandler('pause', null);
        ms.setActionHandler('seekbackward', null);
        ms.setActionHandler('seekforward', null);
        ms.setActionHandler('seekto', null);
      } catch {}
    };
  }, [activeItem, getActiveEl, skip, seek]);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && activeItem) {
      try {
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch {}
    }
  }, [playing, activeItem]);

  return (
    <MediaPlayerContext.Provider
      value={{
        activeItem,
        isAudio,
        isVideo,
        playing,
        currentTime,
        duration,
        muted,
        rate,
        pipSupported,
        audioRef,
        videoRef,
        playItem,
        togglePlay,
        seek,
        skip,
        setMuted,
        setRate,
        openPiP,
        closePlayer,
      }}
    >
      {children}
      {/* Persistent global <audio> element — never unmounts on route change */}
      <audio
        ref={audioRef}
        src={isAudio ? activeItem.media_url : undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        style={{ display: 'none' }}
      />
    </MediaPlayerContext.Provider>
  );
}

export function useMediaPlayer() {
  return useContext(MediaPlayerContext);
}
