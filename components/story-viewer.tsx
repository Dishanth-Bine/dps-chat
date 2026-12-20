"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { getSupabaseClient } from "@/lib/supabase"
import { Plus, User, X } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

interface Story {
  id: string
  user_id: string
  content: string
  created_at: string
  user?: {
    full_name: string
    username: string
    profile_pic_url?: string
  }
}

interface StoryViewerProps {
  isOpen: boolean
  onClose: () => void
}

export function StoryViewer({ isOpen, onClose }: StoryViewerProps) {
  const { user } = useAuth()
  const [stories, setStories] = useState<Story[]>([])
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0)
  const [showAddStory, setShowAddStory] = useState(false)
  const [newStory, setNewStory] = useState("")
  const supabase = getSupabaseClient()

  useEffect(() => {
    if (isOpen) {
      fetchStories()
    }
  }, [isOpen])

  const fetchStories = async () => {
    // For demo, we'll use the users table status field as stories
    const { data } = await supabase
      .from("users")
      .select("id, full_name, username, profile_pic_url, status, updated_at")
      .not("status", "is", null)
      .neq("status", "")
      .order("updated_at", { ascending: false })

    if (data) {
      const storyData = data.map((u) => ({
        id: u.id,
        user_id: u.id,
        content: u.status,
        created_at: u.updated_at,
        user: {
          full_name: u.full_name,
          username: u.username,
          profile_pic_url: u.profile_pic_url,
        },
      }))
      setStories(storyData)
    }
  }

  const addStory = async () => {
    if (!newStory.trim() || !user) return

    const { error } = await supabase.from("users").update({ status: newStory }).eq("id", user.id)

    if (!error) {
      setNewStory("")
      setShowAddStory(false)
      fetchStories()
    }
  }

  const nextStory = () => {
    if (currentStoryIndex < stories.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1)
    } else {
      onClose()
    }
  }

  const prevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1)
    }
  }

  if (showAddStory) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add Your Story</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowAddStory(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <Input
              value={newStory}
              onChange={(e) => setNewStory(e.target.value)}
              placeholder="What's happening?"
              maxLength={200}
            />
            <div className="flex space-x-2">
              <Button onClick={addStory} disabled={!newStory.trim()} className="flex-1">
                Share Story
              </Button>
              <Button variant="outline" onClick={() => setShowAddStory(false)} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md h-96 p-0">
        {stories.length > 0 ? (
          <div className="relative h-full bg-gradient-to-br from-purple-400 to-blue-500 text-white">
            {/* Progress Bar */}
            <div className="absolute top-2 left-2 right-2 flex space-x-1">
              {stories.map((_, index) => (
                <div
                  key={index}
                  className={`h-1 flex-1 rounded ${index <= currentStoryIndex ? "bg-white" : "bg-white/30"}`}
                />
              ))}
            </div>

            {/* Story Header */}
            <div className="absolute top-6 left-4 right-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {stories[currentStoryIndex]?.user?.profile_pic_url ? (
                  <img
                    src={stories[currentStoryIndex].user.profile_pic_url || "/placeholder.svg"}
                    alt="Profile"
                    className="w-8 h-8 rounded-full border-2 border-white"
                  />
                ) : (
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                    <User className="h-4 w-4" />
                  </div>
                )}
                <div>
                  <p className="font-semibold text-sm">{stories[currentStoryIndex]?.user?.full_name}</p>
                  <p className="text-xs opacity-80">
                    {new Date(stories[currentStoryIndex]?.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={onClose} className="text-white hover:bg-white/10">
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Story Content */}
            <div className="absolute inset-0 flex items-center justify-center p-8 mt-16">
              <p className="text-center text-lg font-medium">{stories[currentStoryIndex]?.content}</p>
            </div>

            {/* Navigation */}
            <div className="absolute inset-y-0 left-0 w-1/2" onClick={prevStory} />
            <div className="absolute inset-y-0 right-0 w-1/2" onClick={nextStory} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full space-y-4">
            <p className="text-gray-500">No stories to show</p>
            <Button onClick={() => setShowAddStory(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your Story
            </Button>
          </div>
        )}

        {/* Add Story Button */}
        {stories.length > 0 && (
          <Button onClick={() => setShowAddStory(true)} className="absolute bottom-4 right-4 rounded-full" size="sm">
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
