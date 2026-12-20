"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useAuth } from "@/contexts/auth-context"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { getSupabaseClient } from "@/lib/supabase"
import {
  MessageCircle,
  Lightbulb,
  LogOut,
  Send,
  X,
  Upload,
  Settings,
  Sun,
  Moon,
  Home,
  Search,
  Menu,
  Flame,
  Coffee,
  MoreVertical,
  Edit,
  Trash2,
  Ban,
  UserX,
  AlertTriangle,
  Zap,
  Users,
  BookOpen,
  Sparkles,
} from "lucide-react"
import { EmojiPicker } from "@/components/emoji-picker"
import { ProfileModal } from "@/components/profile-modal"

interface UserType {
  id: string
  full_name: string
  username: string
  class: string
  profile_pic_url?: string
  status?: string
  is_deleted?: boolean
}

interface ChatMessage {
  id: string
  sender_id: string
  receiver_id: string
  group_id?: string
  message: string
  created_at: string
  is_deleted?: boolean
  is_edited?: boolean
  edited_at?: string
  sender?: UserType
}

interface Argument {
  id: string
  creator_id: string
  opponent_id: string
  creator_class: string
  opponent_class: string
  location: string
  status: string
  ended_by?: string
  created_at: string
  creator?: UserType
  opponent?: UserType
}

interface Note {
  id: string
  uploader_id: string
  title: string
  content: string
  type: string
  class: string
  file_name?: string
  file_size?: number
  file_url?: string
  created_at: string
  uploader?: {
    full_name: string
  }
}

interface Group {
  id: string
  name: string
  description: string
  member_count: number
}

interface QuickAction {
  id: string
  title: string
  description: string
  icon: any
  color: string
  action: () => void
}

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const { theme, setTheme } = useTheme()
  const [activeTab, setActiveTab] = useState("home")
  const [users, setUsers] = useState<UserType[]>([])
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null)
  const [selectedChat, setSelectedChat] = useState<"self" | "group" | string | null>(null)
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [groupMessages, setGroupMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [debateTopics, setDebateTopics] = useState<Argument[]>([])
  const [showNewArgument, setShowNewArgument] = useState(false)
  const [newArgument, setNewArgument] = useState({
    opponent_id: "",
    opponent_class: "",
    location: "",
  })
  const [ideaMessage, setIdeaMessage] = useState("")
  const supabase = getSupabaseClient()
  const [selectedProfile, setSelectedProfile] = useState<UserType | null>(null)
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [isOwnProfile, setIsOwnProfile] = useState(false)
  const [notes, setNotes] = useState<Note[]>([])
  const [showAddNote, setShowAddNote] = useState(false)
  const [newNote, setNewNote] = useState({ title: "", content: "", type: "notes" })
  const [currentGroup, setCurrentGroup] = useState<Group | null>(null)
  const [showSidebar, setShowSidebar] = useState(false)
  const [editingMessage, setEditingMessage] = useState<string | null>(null)
  const [editMessageText, setEditMessageText] = useState("")
  const [showDeleteAccount, setShowDeleteAccount] = useState(false)
  const [blockedUsers, setBlockedUsers] = useState<string[]>([])

  useEffect(() => {
    if (!user) {
      router.push("/auth")
      return
    }
    fetchDPSGroup()
    fetchUsers()
    fetchDebateTopics()
    fetchBlockedUsers()
  }, [user, router])

  useEffect(() => {
    if (selectedChat === "group") {
      fetchGroupMessages()
    } else if (selectedUser) {
      fetchChatMessages()
    }
  }, [selectedChat, selectedUser])

  useEffect(() => {
    if (activeTab === "study") {
      fetchNotes()
    }
  }, [activeTab])

  const fetchDPSGroup = async () => {
    const { data: groupData } = await supabase.from("groups").select("*").eq("name", "DPS").single()

    if (groupData) {
      const { count } = await supabase
        .from("group_members")
        .select("*", { count: "exact" })
        .eq("group_id", groupData.id)

      setCurrentGroup({
        id: groupData.id,
        name: groupData.name,
        description: groupData.description,
        member_count: count || 0,
      })
    }
  }

  const fetchUsers = async () => {
    const { data: groupData } = await supabase.from("groups").select("id").eq("name", "DPS").single()

    if (groupData) {
      const { data } = await supabase
        .from("group_members")
        .select(`
          users(*)
        `)
        .eq("group_id", groupData.id)
        .neq("users.id", user?.id)

      if (data) {
        const groupUsers = data
          .map((member: any) => member.users)
          .filter((u: UserType) => u && !u.is_deleted && !blockedUsers.includes(u.id))
        setUsers(groupUsers)
      }
    }
  }

  const fetchBlockedUsers = async () => {
    if (!user) return

    const { data } = await supabase.from("blocked_users").select("blocked_id").eq("blocker_id", user.id)

    if (data) {
      setBlockedUsers(data.map((block) => block.blocked_id))
    }
  }

  const fetchChatMessages = async () => {
    if (!selectedUser || !user) return

    const { data } = await supabase
      .from("chat_messages")
      .select(`
        *,
        sender:users!chat_messages_sender_id_fkey(*)
      `)
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${selectedUser.id}),and(sender_id.eq.${selectedUser.id},receiver_id.eq.${user.id})`,
      )
      .is("group_id", null)
      .order("created_at", { ascending: true })

    if (data) setChatMessages(data)
  }

  const fetchGroupMessages = async () => {
    if (!currentGroup || !user) return

    const { data } = await supabase
      .from("chat_messages")
      .select(`
        *,
        sender:users!chat_messages_sender_id_fkey(*)
      `)
      .eq("group_id", currentGroup.id)
      .order("created_at", { ascending: true })

    if (data) setGroupMessages(data)
  }

  const fetchDebateTopics = async () => {
    const { data } = await supabase
      .from("arguments")
      .select(`
        *,
        creator:users!arguments_creator_id_fkey(*),
        opponent:users!arguments_opponent_id_fkey(*)
      `)
      .order("created_at", { ascending: false })

    if (data) setDebateTopics(data)
  }

  const fetchNotes = async () => {
    const { data } = await supabase
      .from("notes")
      .select(`
    *,
    uploader:users!notes_uploader_id_fkey(full_name)
  `)
      .order("created_at", { ascending: false })

    if (data) setNotes(data)
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !user) return

    const messageData: any = {
      sender_id: user.id,
      message: newMessage,
    }

    if (selectedChat === "group" && currentGroup) {
      messageData.group_id = currentGroup.id
    } else if (selectedUser) {
      messageData.receiver_id = selectedUser.id
    } else {
      return
    }

    const { error } = await supabase.from("chat_messages").insert([messageData])

    if (!error) {
      setNewMessage("")
      if (selectedChat === "group") {
        fetchGroupMessages()
      } else {
        fetchChatMessages()
      }
    } else {
      console.error("Error sending message:", error)
      alert("Couldn't send message, try again!")
    }
  }

  const deleteMessage = async (messageId: string) => {
    const { error } = await supabase
      .from("chat_messages")
      .update({ is_deleted: true })
      .eq("id", messageId)
      .eq("sender_id", user?.id)

    if (!error) {
      if (selectedChat === "group") {
        fetchGroupMessages()
      } else {
        fetchChatMessages()
      }
    } else {
      alert("Couldn't delete message!")
    }
  }

  const editMessage = async (messageId: string, newText: string) => {
    if (!newText.trim()) return

    const { error } = await supabase
      .from("chat_messages")
      .update({
        message: newText,
        is_edited: true,
        edited_at: new Date().toISOString(),
      })
      .eq("id", messageId)
      .eq("sender_id", user?.id)

    if (!error) {
      setEditingMessage(null)
      setEditMessageText("")
      if (selectedChat === "group") {
        fetchGroupMessages()
      } else {
        fetchChatMessages()
      }
    } else {
      alert("Couldn't edit message!")
    }
  }

  const blockUser = async (userId: string) => {
    if (!user) return

    const { error } = await supabase.from("blocked_users").insert([
      {
        blocker_id: user.id,
        blocked_id: userId,
      },
    ])

    if (!error) {
      alert("User blocked! 🚫")
      fetchBlockedUsers()
      fetchUsers()
      if (selectedUser?.id === userId) {
        setSelectedUser(null)
        setSelectedChat(null)
      }
    } else {
      alert("Couldn't block user!")
    }
  }

  const unblockUser = async (userId: string) => {
    if (!user) return

    const { error } = await supabase.from("blocked_users").delete().eq("blocker_id", user.id).eq("blocked_id", userId)

    if (!error) {
      alert("User unblocked! ✅")
      fetchBlockedUsers()
      fetchUsers()
    } else {
      alert("Couldn't unblock user!")
    }
  }

  const deleteAccount = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from("users")
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select() // Add this to get the updated record back

      if (error) {
        console.error("Delete error:", error)
        alert("Couldn't delete account!")
        return
      }

      if (!data || data.length === 0) {
        alert("Account not found!")
        return
      }

      alert("Account deleted! 😢 We'll miss you!")
      await signOut()
      router.push("/auth")
    } catch (err) {
      console.error("Unexpected error:", err)
      alert("Something went wrong!")
    }
  }

  const createArgument = async () => {
    if (!user || !newArgument.opponent_id || !newArgument.location) return

    const { error } = await supabase.from("arguments").insert([
      {
        creator_id: user.id,
        opponent_id: newArgument.opponent_id,
        creator_class: user.class,
        opponent_class: newArgument.opponent_class,
        location: newArgument.location,
      },
    ])

    if (!error) {
      setShowNewArgument(false)
      setNewArgument({ opponent_id: "", opponent_class: "", location: "" })
      fetchDebateTopics()
    }
  }

  const createNote = async () => {
    if (!newNote.title.trim() || !user || !newNote.content) return

    const { error } = await supabase.from("notes").insert([
      {
        uploader_id: user.id,
        title: newNote.title,
        content: newNote.content,
        type: newNote.type,
        class: user.class,
        file_name: newNote.content,
        file_size: 1024000,
        file_url: `/pdfs/${newNote.content}`,
      },
    ])

    if (!error) {
      setNewNote({ title: "", content: "", type: "notes" })
      setShowAddNote(false)
      fetchNotes()
    }
  }

  const sendIdea = async () => {
    if (!ideaMessage.trim() || !user) return

    const { error } = await supabase.from("ideas").insert([
      {
        sender_id: user.id,
        message: ideaMessage,
      },
    ])

    if (!error) {
      setIdeaMessage("")
      alert("Your idea has been sent! 🚀")
    }
  }

  const handleLogout = async () => {
    await signOut()
    router.push("/auth")
  }

  const handleEmojiSelect = (emoji: string) => {
    setNewMessage((prev) => prev + emoji)
  }

  const openProfile = (profileUser: UserType, isOwn = false) => {
    setSelectedProfile(profileUser)
    setIsOwnProfile(isOwn)
    setShowProfileModal(true)
  }

  const handleStartChatFromProfile = () => {
    if (selectedProfile) {
      setSelectedUser(selectedProfile)
      setSelectedChat(selectedProfile.id)
      setShowProfileModal(false)
      setActiveTab("chats")
    }
  }

  const handlePDFUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== "application/pdf") {
      alert("Only PDF files are allowed!")
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("File too big! Keep it under 10MB")
      return
    }

    setNewNote((prev) => ({ ...prev, content: file.name }))
  }

  const downloadPDF = (fileName: string, title: string) => {
    alert(`Downloading: ${title} (${fileName})`)
  }

  const startEditingMessage = (messageId: string, currentText: string) => {
    setEditingMessage(messageId)
    setEditMessageText(currentText)
  }

  const cancelEditing = () => {
    setEditingMessage(null)
    setEditMessageText("")
  }

  const quickActions: QuickAction[] = [
    {
      id: "start-chat",
      title: "Start a Chat",
      description: "Message someone new",
      icon: MessageCircle,
      color: "bg-blue-500",
      action: () => setActiveTab("chats"),
    },
    {
      id: "challenge-someone",
      title: "Challenge Someone",
      description: "Start some drama",
      icon: Flame,
      color: "bg-orange-500",
      action: () => setActiveTab("drama"),
    },
    {
      id: "share-notes",
      title: "Share Notes",
      description: "Upload study materials",
      icon: BookOpen,
      color: "bg-green-500",
      action: () => setActiveTab("study"),
    },
    {
      id: "random-idea",
      title: "Share an Idea",
      description: "Drop your thoughts",
      icon: Lightbulb,
      color: "bg-purple-500",
      action: () => setActiveTab("ideas"),
    },
  ]

  if (!user) return null

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      {/* Mobile Header */}
      <header className="lg:hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-gray-200 dark:border-slate-700 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-sm">D</span>
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                DPS
              </h1>
            </div>
            <Badge
              variant="secondary"
              className="text-xs bg-blue-100 text-blue-700 dark:bg-slate-800 dark:text-blue-300"
            >
              {currentGroup?.member_count || 0} online
            </Badge>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowSidebar(true)}>
              <Menu className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-40 w-72 h-screen bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-r border-gray-200 dark:border-slate-700 transition-transform ${showSidebar ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
        >
          <div className="flex flex-col h-full">
            {/* Logo Section */}
            <div className="p-6 border-b border-gray-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-white font-bold">D</span>
                  </div>
                  <div>
                    <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                      DPS
                    </h1>
                    <p className="text-xs text-gray-500 dark:text-slate-400">Where everyone hangs out</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => setShowSidebar(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4">
              <div className="space-y-2">
                {[
                  { id: "home", label: "Home", icon: Home, color: "text-blue-600" },
                  { id: "explore", label: "Explore", icon: Search, color: "text-green-600" },
                  { id: "chats", label: "Chats", icon: MessageCircle, color: "text-purple-600" },
                  { id: "drama", label: "Drama Zone", icon: Flame, color: "text-orange-600" },
                  { id: "study", label: "Study Hub", icon: Coffee, color: "text-amber-600" },
                  { id: "ideas", label: "Idea Box", icon: Lightbulb, color: "text-yellow-600" },
                ].map(({ id, label, icon: Icon, color }) => (
                  <button
                    key={id}
                    onClick={() => {
                      setActiveTab(id)
                      setShowSidebar(false)
                    }}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-left transition-all duration-200 ${
                      activeTab === id
                        ? "bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-slate-800 dark:to-slate-700 text-blue-700 dark:text-blue-300 shadow-md"
                        : "hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-300"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${activeTab === id ? color : ""}`} />
                    <span className="font-medium">{label}</span>
                  </button>
                ))}
              </div>
            </nav>

            {/* User Profile Section */}
            <div className="p-4 border-t border-gray-200 dark:border-slate-700">
              <div className="flex items-center space-x-3 mb-4 p-3 bg-gray-50 dark:bg-slate-800 rounded-xl">
                <Avatar className="h-12 w-12 ring-2 ring-blue-200 dark:ring-slate-600">
                  <AvatarImage src={user.profile_pic_url || "/placeholder.svg"} />
                  <AvatarFallback className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold">
                    {user.full_name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white truncate">{user.full_name}</p>
                  <p className="text-sm text-gray-500 dark:text-slate-400 truncate">@{user.username}</p>
                  <Badge variant="outline" className="text-xs mt-1">
                    Class {user.class}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="flex flex-col items-center p-2 h-auto"
                >
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  <span className="text-xs mt-1">Theme</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => openProfile(user, true)}
                  className="flex flex-col items-center p-2 h-auto"
                >
                  <Settings className="h-4 w-4" />
                  <span className="text-xs mt-1">Profile</span>
                </Button>
                <Dialog open={showDeleteAccount} onOpenChange={setShowDeleteAccount}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="flex flex-col items-center p-2 h-auto text-red-500">
                      <UserX className="h-4 w-4" />
                      <span className="text-xs mt-1">Delete</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className="flex items-center text-red-600">
                        <AlertTriangle className="h-5 w-5 mr-2" />
                        Delete Account?
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <p className="text-muted-foreground">
                        Are you sure you want to delete your account? This action cannot be undone and you'll lose all
                        your messages, notes, and everything! 😢
                      </p>
                      <div className="flex space-x-2">
                        <Button variant="destructive" onClick={deleteAccount} className="flex-1">
                          Yes, Delete My Account
                        </Button>
                        <Button variant="outline" onClick={() => setShowDeleteAccount(false)} className="flex-1">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  className="flex flex-col items-center p-2 h-auto"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="text-xs mt-1">Logout</span>
                </Button>
              </div>
            </div>
          </div>
        </aside>

        {/* Overlay for mobile */}
        {showSidebar && (
          <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setShowSidebar(false)} />
        )}

        {/* Main Content */}
        <main className="flex-1 lg:ml-0">
          <div className="max-w-6xl mx-auto p-4 lg:p-6">
            {/* Home Tab */}
            {activeTab === "home" && (
              <div className="space-y-8">
                {/* Welcome Section */}
                <div className="text-center space-y-4">
                  <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-slate-800 dark:to-slate-700 px-4 py-2 rounded-full">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-700 dark:text-blue-300">Welcome back!</span>
                  </div>
                  <h2 className="text-4xl font-bold text-gray-900 dark:text-white">
                    Hey {user.full_name.split(" ")[0]}! 👋
                  </h2>
                  <p className="text-xl text-gray-600 dark:text-slate-300">What's happening in DPS today?</p>
                </div>

                {/* Quick Actions */}
                <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-700 border-blue-200 dark:border-slate-600">
                  <CardHeader>
                    <CardTitle className="flex items-center text-blue-700 dark:text-blue-300">
                      <Zap className="h-5 w-5 mr-2" />
                      Quick Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {quickActions.map((action) => (
                        <button
                          key={action.id}
                          onClick={action.action}
                          className="p-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-600 hover:shadow-lg transition-all duration-200 text-left group"
                        >
                          <div
                            className={`w-10 h-10 ${action.color} rounded-lg flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}
                          >
                            <action.icon className="h-5 w-5 text-white" />
                          </div>
                          <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{action.title}</h3>
                          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{action.description}</p>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Recent Activity */}
                <Card className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-slate-800 dark:to-slate-700 border-orange-200 dark:border-slate-600">
                  <CardHeader>
                    <CardTitle className="flex items-center text-orange-700 dark:text-orange-300">
                      <Flame className="h-5 w-5 mr-2" />
                      Latest Drama
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {debateTopics.length > 0 ? (
                      <div className="space-y-3">
                        {debateTopics.slice(0, 3).map((arg) => (
                          <div
                            key={arg.id}
                            className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-orange-200 dark:border-slate-600"
                          >
                            <div className="flex items-center space-x-3">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={arg.creator?.profile_pic_url || "/placeholder.svg"} />
                                <AvatarFallback>{arg.creator?.full_name.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-2">
                                  <span className="font-medium text-sm">{arg.creator?.full_name}</span>
                                  <span className="text-gray-500 text-sm">vs</span>
                                  <span className="font-medium text-sm">{arg.opponent?.full_name}</span>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-slate-400">
                                  {arg.location} • {new Date(arg.created_at).toLocaleDateString()}
                                </p>
                              </div>
                              <Badge
                                variant={
                                  arg.status === "pending"
                                    ? "secondary"
                                    : arg.status === "accepted"
                                      ? "default"
                                      : "destructive"
                                }
                                className="text-xs"
                              >
                                {arg.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Flame className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500 dark:text-slate-400">No Drama yet... surprisingly peaceful! 😇</p>
                        <Button onClick={() => setActiveTab("drama")} variant="outline" size="sm" className="mt-3">
                          Start Some FIGHT 🔥
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Explore Tab */}
            {activeTab === "explore" && (
              <div className="space-y-6">
                <div className="text-center space-y-4">
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Discover DPS 🌟</h2>
                  <p className="text-gray-600 dark:text-slate-300">Find and connect with your classmates</p>
                  <Input
                    placeholder="Search for someone..."
                    className="max-w-md mx-auto bg-white/50 dark:bg-slate-800/50 backdrop-blur border-blue-200 dark:border-slate-600"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {users.map((u) => (
                    <Card
                      key={u.id}
                      className="cursor-pointer hover:shadow-xl transition-all duration-300 bg-white/70 dark:bg-slate-800/70 backdrop-blur border-gray-200 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-500 group"
                      onClick={() => openProfile(u, false)}
                    >
                      <CardContent className="p-6 text-center relative">
                        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Actions for {u.full_name}</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-3">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedUser(u)
                                    setSelectedChat(u.id)
                                    setActiveTab("chats")
                                  }}
                                  className="w-full"
                                >
                                  <MessageCircle className="h-4 w-4 mr-2" />
                                  Start Chat
                                </Button>
                                {blockedUsers.includes(u.id) ? (
                                  <Button
                                    variant="outline"
                                    onClick={() => unblockUser(u.id)}
                                    className="w-full text-green-600"
                                  >
                                    <Ban className="h-4 w-4 mr-2" />
                                    Unblock User
                                  </Button>
                                ) : (
                                  <Button variant="destructive" onClick={() => blockUser(u.id)} className="w-full">
                                    <Ban className="h-4 w-4 mr-2" />
                                    Block User
                                  </Button>
                                )}
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>
                        <Avatar className="h-20 w-20 mx-auto mb-4 ring-4 ring-blue-100 dark:ring-slate-700 group-hover:ring-blue-300 dark:group-hover:ring-blue-500 transition-all">
                          <AvatarImage src={u.profile_pic_url || "/placeholder.svg"} />
                          <AvatarFallback className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-bold">
                            {u.full_name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">{u.full_name}</h3>
                        <p className="text-blue-600 dark:text-blue-400 font-medium">@{u.username}</p>
                        <Badge variant="outline" className="mt-2">
                          Class {u.class}
                        </Badge>
                        {u.status && (
                          <div className="mt-3 p-2 bg-blue-50 dark:bg-slate-800 rounded-lg border border-blue-200 dark:border-slate-600">
                            <p className="text-sm text-blue-700 dark:text-blue-300">{u.status}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Chats Tab */}
            {activeTab === "chats" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Chat List */}
                <Card className="lg:col-span-1 bg-white/70 dark:bg-slate-800/70 backdrop-blur border-blue-200 dark:border-slate-600">
                  <CardHeader>
                    <CardTitle className="text-blue-700 dark:text-blue-300">Your Chats 💬</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {/* DPS Group Chat */}
                    <button
                      onClick={() => {
                        setSelectedChat("group")
                        setSelectedUser(null)
                      }}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedChat === "group"
                          ? "bg-blue-100 dark:bg-slate-700 border border-blue-300 dark:border-blue-500"
                          : "hover:bg-gray-100 dark:hover:bg-slate-700"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
                          <Users className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">DPS Group</p>
                          <p className="text-sm text-gray-500 dark:text-slate-400">
                            {currentGroup?.member_count || 0} members
                          </p>
                        </div>
                      </div>
                    </button>

                    {/* Self chat */}
                    <button
                      onClick={() => {
                        setSelectedUser(user)
                        setSelectedChat("self")
                      }}
                      className={`w-full text-left p-3 rounded-lg transition-colors ${
                        selectedChat === "self"
                          ? "bg-blue-100 dark:bg-slate-700 border border-blue-300 dark:border-blue-500"
                          : "hover:bg-gray-100 dark:hover:bg-slate-700"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={user.profile_pic_url || "/placeholder.svg"} />
                          <AvatarFallback className="bg-gradient-to-r from-purple-600 to-pink-600 text-white">
                            {user.full_name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">You (notes to self)</p>
                          <p className="text-sm text-gray-500 dark:text-slate-400">Your personal space</p>
                        </div>
                      </div>
                    </button>

                    {/* Other users */}
                    {users.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => {
                          setSelectedUser(u)
                          setSelectedChat(u.id)
                        }}
                        className={`w-full text-left p-3 rounded-lg transition-colors ${
                          selectedChat === u.id
                            ? "bg-blue-100 dark:bg-slate-700 border border-blue-300 dark:border-blue-500"
                            : "hover:bg-gray-100 dark:hover:bg-slate-700"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={u.profile_pic_url || "/placeholder.svg"} />
                            <AvatarFallback className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                              {u.full_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{u.full_name}</p>
                            <p className="text-sm text-gray-500 dark:text-slate-400">Class {u.class}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </CardContent>
                </Card>

                {/* Chat Area */}
                <Card className="lg:col-span-2 bg-white/70 dark:bg-slate-800/70 backdrop-blur border-blue-200 dark:border-slate-600">
                  {selectedChat ? (
                    <>
                      <CardHeader className="border-b border-gray-200 dark:border-slate-600">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {selectedChat === "group" ? (
                              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
                                <Users className="h-5 w-5 text-white" />
                              </div>
                            ) : (
                              <Avatar className="h-10 w-10">
                                <AvatarImage
                                  src={
                                    selectedChat === "self"
                                      ? user.profile_pic_url || "/placeholder.svg"
                                      : selectedUser?.profile_pic_url || "/placeholder.svg"
                                  }
                                />
                                <AvatarFallback>
                                  {selectedChat === "self"
                                    ? user.full_name.charAt(0)
                                    : selectedUser?.full_name.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                            )}
                            <div>
                              <CardTitle className="text-lg">
                                {selectedChat === "group"
                                  ? "DPS Group"
                                  : selectedChat === "self"
                                    ? "Your Notes 📝"
                                    : selectedUser?.full_name}
                              </CardTitle>
                              <p className="text-sm text-gray-500 dark:text-slate-400">
                                {selectedChat === "group"
                                  ? `${currentGroup?.member_count || 0} members`
                                  : selectedChat === "self"
                                    ? "Talk to yourself"
                                    : `Class ${selectedUser?.class}`}
                              </p>
                            </div>
                          </div>
                          {selectedUser && selectedChat !== "self" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => blockUser(selectedUser.id)}
                              className="text-red-500"
                            >
                              <Ban className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="flex flex-col h-96">
                        <div className="flex-1 overflow-y-auto space-y-3 py-4">
                          {(selectedChat === "group" ? groupMessages : chatMessages).map((msg) => (
                            <div
                              key={msg.id}
                              className={`flex ${msg.sender_id === user.id ? "justify-end" : "justify-start"}`}
                            >
                              {msg.is_deleted ? (
                                <div className="max-w-xs px-4 py-2 rounded-2xl bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-slate-400 italic">
                                  Message deleted
                                </div>
                              ) : editingMessage === msg.id ? (
                                <div className="max-w-xs space-y-2">
                                  <Input
                                    value={editMessageText}
                                    onChange={(e) => setEditMessageText(e.target.value)}
                                    className="text-sm"
                                    autoFocus
                                  />
                                  <div className="flex space-x-1">
                                    <Button
                                      size="sm"
                                      onClick={() => editMessage(msg.id, editMessageText)}
                                      className="text-xs"
                                    >
                                      Save
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={cancelEditing} className="text-xs">
                                      Cancel
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <div className="group relative max-w-xs">
                                  <div
                                    className={`px-4 py-2 rounded-2xl ${
                                      msg.sender_id === user.id
                                        ? "bg-blue-500 text-white"
                                        : "bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-white"
                                    }`}
                                  >
                                    {selectedChat === "group" && msg.sender_id !== user.id && (
                                      <p className="text-xs opacity-70 mb-1">{msg.sender?.full_name}</p>
                                    )}
                                    {msg.message}
                                    {msg.is_edited && <span className="text-xs opacity-70 ml-2">(edited)</span>}
                                  </div>
                                  {msg.sender_id === user.id && (
                                    <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <div className="flex space-x-1">
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => startEditingMessage(msg.id, msg.message)}
                                          className="h-6 w-6 p-0"
                                        >
                                          <Edit className="h-3 w-3" />
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          onClick={() => deleteMessage(msg.id)}
                                          className="h-6 w-6 p-0 text-red-500"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="flex space-x-2 items-end pt-4 border-t border-gray-200 dark:border-slate-600">
                          <div className="flex-1">
                            <Input
                              value={newMessage}
                              onChange={(e) => setNewMessage(e.target.value)}
                              placeholder={
                                selectedChat === "group"
                                  ? "Message DPS group..."
                                  : selectedChat === "self"
                                    ? "Write a note to yourself..."
                                    : `Message ${selectedUser?.full_name.split(" ")[0]}...`
                              }
                              onKeyPress={(e) => e.key === "Enter" && sendMessage()}
                              className="rounded-full"
                              autoFocus
                            />
                          </div>
                          <EmojiPicker onEmojiSelect={handleEmojiSelect} />
                          <Button
                            onClick={sendMessage}
                            size="sm"
                            className="rounded-full"
                            disabled={!newMessage.trim()}
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </>
                  ) : (
                    <CardContent className="flex items-center justify-center h-96">
                      <div className="text-center">
                        <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500 dark:text-slate-400">Select a chat to start messaging!</p>
                      </div>
                    </CardContent>
                  )}
                </Card>
              </div>
            )}

            {/* Drama Tab */}
            {activeTab === "drama" && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-3xl font-bold text-orange-600 dark:text-orange-400 flex items-center justify-center">
                    <Flame className="h-8 w-8 mr-3" />
                    Drama Zone
                    <Flame className="h-8 w-8 ml-3" />
                  </h2>
                  <p className="text-gray-600 dark:text-slate-300">Where legends are born and egos die 💀</p>
                </div>

                <div className="flex justify-center">
                  <Button onClick={() => setShowNewArgument(true)} className="bg-orange-500 hover:bg-orange-600">
                    <Flame className="h-4 w-4 mr-2" />
                    Start a Fight
                  </Button>
                </div>

                {showNewArgument && (
                  <Card className="bg-orange-50 dark:bg-slate-800 border-orange-200 dark:border-slate-600">
                    <CardHeader>
                      <CardTitle className="text-orange-700 dark:text-orange-300">Who you tryna fight? 🥊</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">Pick your opponent</label>
                        <select
                          value={newArgument.opponent_id}
                          onChange={(e) => {
                            const selectedUser = users.find((u) => u.id === e.target.value)
                            setNewArgument((prev) => ({
                              ...prev,
                              opponent_id: e.target.value,
                              opponent_class: selectedUser?.class || "",
                            }))
                          }}
                          className="w-full p-2 border rounded-md bg-white dark:bg-slate-700 border-gray-300 dark:border-slate-600"
                        >
                          <option value="">Choose your victim...</option>
                          {users.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.full_name} (Class {u.class})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Where's it going down?</label>
                        <Input
                          value={newArgument.location}
                          onChange={(e) => setNewArgument((prev) => ({ ...prev, location: e.target.value }))}
                          placeholder="Basketball court, cafeteria, behind the gym..."
                        />
                      </div>
                      <div className="flex space-x-2">
                        <Button onClick={createArgument} className="bg-orange-500 hover:bg-orange-600">
                          Let's Go! 🔥
                        </Button>
                        <Button variant="outline" onClick={() => setShowNewArgument(false)}>
                          Nah, I'm scared
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="grid gap-4">
                  {debateTopics.length > 0 ? (
                    debateTopics.map((arg) => (
                      <Card
                        key={arg.id}
                        className="hover:shadow-md transition-shadow bg-white dark:bg-slate-800 border-orange-200 dark:border-slate-600"
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={arg.creator?.profile_pic_url || "/placeholder.svg"} />
                              <AvatarFallback>{arg.creator?.full_name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center space-x-2 mb-2">
                                <span className="font-medium">{arg.creator?.full_name}</span>
                                <span className="text-gray-500 dark:text-slate-400">vs</span>
                                <span className="font-medium">{arg.opponent?.full_name}</span>
                                <Badge
                                  variant={
                                    arg.status === "pending"
                                      ? "secondary"
                                      : arg.status === "accepted"
                                        ? "default"
                                        : "destructive"
                                  }
                                  className="ml-auto"
                                >
                                  {arg.status === "pending" ? "waiting for response..." : arg.status}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-500 dark:text-slate-400">
                                Class {arg.creator_class} vs Class {arg.opponent_class} • Going down at {arg.location}
                              </p>
                              <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                                {new Date(arg.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <Card className="bg-white dark:bg-slate-800">
                      <CardContent className="p-6 text-center">
                        <Flame className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500 dark:text-slate-400">No fights yet... everyone's being nice 😇</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {/* Study Tab */}
            {activeTab === "study" && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-3xl font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center">
                    <Coffee className="h-8 w-8 mr-2" />
                    Study Hub
                  </h2>
                  <p className="text-gray-600 dark:text-slate-300">
                    Drop your PDFs here - notes, syllabus, whatever helps! 📚
                  </p>
                </div>

                <div className="flex justify-center">
                  <Button onClick={() => setShowAddNote(true)} className="bg-amber-500 hover:bg-amber-600">
                    <Upload className="h-4 w-4 mr-2" />
                    Upload PDF
                  </Button>
                </div>

                {showAddNote && (
                  <Card className="bg-amber-50 dark:bg-slate-800 border-amber-200 dark:border-slate-600">
                    <CardHeader>
                      <CardTitle className="text-amber-700 dark:text-amber-300">Share a PDF 📄</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">What's this PDF about?</label>
                        <Input
                          value={newNote.title}
                          onChange={(e) => setNewNote((prev) => ({ ...prev, title: e.target.value }))}
                          placeholder="Math formulas, history notes, exam syllabus..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Type</label>
                        <select
                          value={newNote.type}
                          onChange={(e) => setNewNote((prev) => ({ ...prev, type: e.target.value }))}
                          className="w-full p-2 border rounded-md bg-white dark:bg-slate-700 border-gray-300 dark:border-slate-600"
                        >
                          <option value="notes">Study Notes</option>
                          <option value="syllabus">Syllabus</option>
                          <option value="extra">Random Helpful Stuff</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Upload PDF</label>
                        <div className="border-2 border-dashed border-gray-300 dark:border-slate-600 rounded-lg p-6 text-center">
                          <input
                            type="file"
                            accept=".pdf"
                            onChange={handlePDFUpload}
                            className="hidden"
                            id="pdf-upload"
                          />
                          <label htmlFor="pdf-upload" className="cursor-pointer">
                            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-600 dark:text-slate-400">
                              Click to upload PDF or drag and drop
                            </p>
                            <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">PDF files only, max 10MB</p>
                          </label>
                          {newNote.content && (
                            <div className="mt-2 text-sm text-green-600">✅ PDF ready to upload: {newNote.content}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button onClick={createNote} disabled={!newNote.title.trim() || !newNote.content}>
                          Share PDF!
                        </Button>
                        <Button variant="outline" onClick={() => setShowAddNote(false)}>
                          Maybe Later
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="grid gap-4">
                  {notes.length > 0 ? (
                    notes.map((note) => (
                      <Card key={note.id} className="hover:shadow-md transition-shadow bg-white dark:bg-slate-800">
                        <CardHeader>
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-lg flex items-center">📄 {note.title}</CardTitle>
                              <p className="text-sm text-gray-500 dark:text-slate-400">
                                Shared by {note.uploader?.full_name} • Class {note.class}
                              </p>
                            </div>
                            <Badge
                              variant={
                                note.type === "syllabus" ? "default" : note.type === "notes" ? "secondary" : "outline"
                              }
                            >
                              {note.type}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className="bg-red-100 dark:bg-red-900/20 p-2 rounded">
                                <span className="text-red-600 font-bold text-xs">PDF</span>
                              </div>
                              <div>
                                <p className="font-medium">{note.file_name || note.content}</p>
                                <p className="text-xs text-gray-500 dark:text-slate-400">
                                  {note.file_size ? `${Math.round(note.file_size / 1024)} KB` : "Unknown size"}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => downloadPDF(note.file_name || note.content, note.title)}
                            >
                              Download 📥
                            </Button>
                          </div>
                          <p className="text-xs text-gray-400 dark:text-slate-500 mt-2">
                            Uploaded {new Date(note.created_at).toLocaleDateString()}
                          </p>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <Card className="bg-white dark:bg-slate-800">
                      <CardContent className="p-6 text-center">
                        <Coffee className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-500 dark:text-slate-400">No PDFs yet... be the first to share! 📚</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {/* Ideas Tab */}
            {activeTab === "ideas" && (
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <h2 className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">Random Ideas 💡</h2>
                  <p className="text-gray-600 dark:text-slate-300">Got something on your mind? Spill it!</p>
                </div>
                <Card className="bg-yellow-50 dark:bg-slate-800 border-yellow-200 dark:border-slate-600">
                  <CardContent className="p-6 space-y-4">
                    <Textarea
                      value={ideaMessage}
                      onChange={(e) => setIdeaMessage(e.target.value)}
                      placeholder="What's your random idea? Could be anything - app improvements, crazy thoughts, suggestions..."
                      rows={4}
                      className="resize-none"
                    />
                    <Button
                      onClick={sendIdea}
                      disabled={!ideaMessage.trim()}
                      className="w-full bg-yellow-500 hover:bg-yellow-600"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send It!
                    </Button>
                    <p className="text-sm text-gray-500 dark:text-slate-400 text-center">
                      Your ideas help make DPS more awesome! 🚀
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Bottom Navigation for Mobile */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-gray-200 dark:border-slate-700">
        <div className="flex">
          {[
            { id: "home", icon: Home, label: "Home" },
            { id: "explore", icon: Search, label: "Explore" },
            { id: "chats", icon: MessageCircle, label: "Chats" },
            { id: "drama", icon: Flame, label: "Drama" },
            { id: "study", icon: Coffee, label: "Study" },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex flex-col items-center py-3 transition-colors ${
                activeTab === id ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-slate-400"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs mt-1 font-medium">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Modals */}
      {selectedProfile && (
        <ProfileModal
          user={selectedProfile}
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          isOwnProfile={isOwnProfile}
          onStartChat={handleStartChatFromProfile}
        />
      )}
    </div>
  )
}
