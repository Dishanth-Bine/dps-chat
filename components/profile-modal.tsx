"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { getSupabaseClient } from "@/lib/supabase"
import { Camera, MessageCircle, User, X } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"

interface UserType {
  id: string
  full_name: string
  username: string
  class: string
  profile_pic_url?: string
  status?: string
}

interface ProfileModalProps {
  user: UserType
  isOpen: boolean
  onClose: () => void
  isOwnProfile?: boolean
  onStartChat?: () => void
}

export function ProfileModal({ user, isOpen, onClose, isOwnProfile = false, onStartChat }: ProfileModalProps) {
  const { user: currentUser } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState({
    status: user.status || "",
    profile_pic_url: user.profile_pic_url || "",
  })
  const [loading, setLoading] = useState(false)
  const supabase = getSupabaseClient()

  const handleSave = async () => {
    if (!currentUser) return

    setLoading(true)
    const { error } = await supabase
      .from("users")
      .update({
        status: editData.status,
        profile_pic_url: editData.profile_pic_url,
      })
      .eq("id", currentUser.id)

    if (!error) {
      setIsEditing(false)
      // Update the user in context if needed
    }
    setLoading(false)
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // For demo purposes, we'll use a placeholder URL
      // In production, you'd upload to Supabase Storage
      const reader = new FileReader()
      reader.onload = (e) => {
        setEditData((prev) => ({
          ...prev,
          profile_pic_url: e.target?.result as string,
        }))
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>{isOwnProfile ? "Your Profile" : `${user.full_name}'s Profile`}</DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Profile Picture */}
          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              {(isEditing ? editData.profile_pic_url : user.profile_pic_url) ? (
                <img
                  src={isEditing ? editData.profile_pic_url : user.profile_pic_url}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-4 border-blue-100"
                />
              ) : (
                <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center border-4 border-blue-200">
                  <User className="h-12 w-12 text-blue-600" />
                </div>
              )}
              {isOwnProfile && isEditing && (
                <label className="absolute bottom-0 right-0 bg-blue-500 text-white p-2 rounded-full cursor-pointer hover:bg-blue-600">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              )}
            </div>

            <div className="text-center">
              <h2 className="text-xl font-bold">{user.full_name}</h2>
              <p className="text-gray-600">@{user.username}</p>
              <Badge variant="secondary">Class {user.class}</Badge>
            </div>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <label className="block text-sm font-medium">Status</label>
            {isOwnProfile && isEditing ? (
              <Textarea
                value={editData.status}
                onChange={(e) => setEditData((prev) => ({ ...prev, status: e.target.value }))}
                placeholder="What's on your mind?"
                rows={3}
                maxLength={200}
              />
            ) : (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-gray-700">{user.status || "No status set"}</p>
              </div>
            )}
          </div>

          {/* Profile Info */}
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600">Full Name</label>
              <p className="text-gray-900">{user.full_name}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">Username</label>
              <p className="text-gray-900">@{user.username}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600">Class</label>
              <p className="text-gray-900">{user.class}</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2">
            {isOwnProfile ? (
              isEditing ? (
                <>
                  <Button onClick={handleSave} disabled={loading} className="flex-1">
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button variant="outline" onClick={() => setIsEditing(false)} className="flex-1">
                    Cancel
                  </Button>
                </>
              ) : (
                <Button onClick={() => setIsEditing(true)} className="w-full">
                  Edit Profile
                </Button>
              )
            ) : (
              <Button onClick={onStartChat} className="w-full">
                <MessageCircle className="h-4 w-4 mr-2" />
                Start Chat
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
