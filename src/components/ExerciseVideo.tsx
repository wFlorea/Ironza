'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Play } from 'lucide-react'
import { Alert } from './ui/Card'
import { Modal } from './ui/Modal'
import { buttonStyles } from './ui/styles'

/** Goes up when a video or its picture changes, because phones keep the ones they have for a day or longer (see `next.config.ts`). */
const VIDEOS_VERSION = 1

const fileUrl = (video: string, type: 'mp4' | 'webp') => `/videos/${video}.${type}?v=${VIDEOS_VERSION}`

/** The picture of an exercise's video, which opens the video in a sheet. `video` is the name of its files in `public/videos`. */
export function ExerciseVideo({ name, video }: { name: string; video: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Watch the video of ${name}`}
        className="press relative shrink-0 rounded-xl [--press-scale:0.92]"
      >
        <Image src={fileUrl(video, 'webp')} alt="" width={480} height={600} unoptimized className="h-20 w-16 rounded-xl object-cover" />
        <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-[3px] border-sunken bg-primary-solid text-on-primary">
          <Play size={11} fill="currentColor" className="translate-x-px" />
        </span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={name}>
        <Player name={name} video={video} />
      </Modal>
    </>
  )
}

/** Loads the video only once the sheet is open, and starts it straight away. The videos have captions and no sound. */
function Player({ name, video }: { name: string; video: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div className="space-y-4 pt-4">
        <Alert>Couldn&apos;t load the video. Check your connection and try again.</Alert>
        <button type="button" onClick={() => setFailed(false)} className={`${buttonStyles.secondary} w-full text-sm`}>
          Try again
        </button>
      </div>
    )
  }
  return (
    <div className="min-h-0 overflow-y-auto pt-4">
      {/* As wide as the sheet, unless the video would then be too tall for the screen. */}
      <div className="relative mx-auto mb-18 aspect-[4/5] w-[min(100%,(88vh-11rem-env(safe-area-inset-bottom))*0.8)]">
        {/* Taller than its picture, so the browser's buttons come under it instead of over the captions. */}
        <video
          src={fileUrl(video, 'mp4')}
          poster={fileUrl(video, 'webp')}
          aria-label={`How to do ${name}`}
          controls
          autoPlay
          muted
          playsInline
          onError={() => setFailed(true)}
          className="absolute inset-x-0 top-0 h-[calc(100%+4.5rem)] w-full rounded-2xl bg-sunken object-top [&:fullscreen]:object-center"
        />
      </div>
    </div>
  )
}
