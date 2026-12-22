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
  const [path, name] = [storyId.slice(0, separator), storyId.slice(separator + 1)]
  const files = Object.keys(stories).filter(file => storyPath(file) === path || storyPath(file).endsWith(`/${path}`))
  if (files.length > 1) throw new Error(`Ambiguous story: ${storyId} matches ${files.join(', ')}`)
  if (files.length === 0) return undefined
  const storyModule = await stories[files[0]]()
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
