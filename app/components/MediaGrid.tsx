"use client";

import Image from "next/image";
import { useId, useRef, useState, type SyntheticEvent } from "react";
import { PlayIcon } from "@phosphor-icons/react";
import { usePlayer } from "@/app/components/player/PlayerProvider";
import { asset } from "@/app/lib/asset";
import type { MediaItem } from "@/app/data/media";

/** Keep offscreen movies out of the network queue until someone opens a clip. */
function MediaPreview({ item }: { item: MediaItem }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const { pause } = usePlayer();
  const id = useId();

  function startVideo(e: SyntheticEvent<HTMLVideoElement>) {
    pause();
    for (const video of document.querySelectorAll<HTMLVideoElement>("video:not([data-scan])")) {
      if (video !== e.currentTarget) video.pause();
    }
  }

  return (
    <div id={item.id} className="media-item" tabIndex={-1}>
      <button className="preview-button" type="button" aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}>
        <span className="preview-art">
          <Image src={asset(item.thumbnail)} alt="" width={540} height={340}
            loading={item.id === "chippy" ? "eager" : "lazy"} />
          {item.kind === "video" && (
            <span className="clip-time">
              <PlayIcon weight="fill" size={13} aria-hidden="true" />
              <span className="sr-only">Watch </span>{item.duration}
            </span>
          )}
        </span>
        <span className="preview-title">{item.title}</span>
      </button>
      <dialog className="media-dialog" ref={dialog} aria-labelledby={id} onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="window">
          <div className="title-bar">
            <div className="title-bar-text" id={id}>{item.title}</div>
            <div className="title-bar-controls">
              <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} />
            </div>
          </div>
          <div className="window-body">
            {open && (item.kind === "video" ? (
              <video controls playsInline autoPlay poster={asset(item.thumbnail)}
                src={asset(item.src)} onPlay={startVideo} aria-label={item.title}>
                <track kind="captions" label="English sound cues" srcLang="en"
                  src={asset(item.captions)} />
              </video>
            ) : (
              <Image src={asset(item.src)} alt={item.description} width={1200} height={900} />
            ))}
            <p>{item.description}</p>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function MediaGrid({ items }: { items: MediaItem[] }) {
  return <div className="media-grid">{items.map(item => <MediaPreview item={item} key={item.id} />)}</div>;
}
