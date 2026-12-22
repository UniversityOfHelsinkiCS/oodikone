import { StrictMode, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'

import '@/styles/custom.css'

type StoryModule = Record<string, ComponentType<Record<string, unknown>>>
type MountParams = { story: string; props?: Record<string, unknown> }
type GalleryWindow = Window & { mount: (params: MountParams) => Promise<void>; unmount: () => Promise<void> }

const stories = import.meta.glob<StoryModule>('../../tests/**/*.story.tsx')
const storyPath = (file: string) => file.replace(/^\.\.\/\.\.\/tests\//, '').replace(/\.story\.tsx$/, '')

const resolveStory = async (storyId: string) => {
  const separator = storyId.lastIndexOf('/')
  if (separator === -1) throw new Error(`Story id must be <path>/<export>: ${storyId}`)
  const [path, name] = [storyId.slice(0, separator), storyId.slice(separator + 1)]
  const file = Object.keys(stories).find(storyFile => storyPath(storyFile) === path)
  if (!file) return undefined
  const storyModule = await stories[file]()
  return storyModule[name]
}

let root: Root | undefined

const galleryWindow = window as unknown as GalleryWindow

galleryWindow.mount = async ({ story, props }) => {
  const Story = await resolveStory(story)
  if (!Story) throw new Error(`Unknown story: ${story}`)
  root ??= createRoot(document.getElementById('root')!)
  flushSync(() =>
    root!.render(
      <StrictMode>
        <Story {...props} />
      </StrictMode>
    )
  )
}

galleryWindow.unmount = () => {
  root?.unmount()
  root = undefined
  return Promise.resolve()
}
