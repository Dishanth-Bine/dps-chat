"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { ImageIcon } from "lucide-react"

// Popular GIF categories with sample GIFs
const GIF_CATEGORIES = {
  reactions: [
    "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif", // thumbs up
    "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", // applause
    "https://media.giphy.com/media/3o7abAHdYvZdBNnGZq/giphy.gif", // mind blown
    "https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif", // happy dance
    "https://media.giphy.com/media/l0HlvtIPzPdt2usKs/giphy.gif", // crying
    "https://media.giphy.com/media/3o7absbD7PbTFQa0c8/giphy.gif", // laughing
  ],
  animals: [
    "https://media.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif", // cat
    "https://media.giphy.com/media/mCRJDo24UvJMA/giphy.gif", // dog
    "https://media.giphy.com/media/3o7abKhOpu0NwenH3O/giphy.gif", // panda
    "https://media.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif", // penguin
  ],
  memes: [
    "https://media.giphy.com/media/3o7abAHdYvZdBNnGZq/giphy.gif", // this is fine
    "https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif", // drake pointing
    "https://media.giphy.com/media/l0HlvtIPzPdt2usKs/giphy.gif", // confused
    "https://media.giphy.com/media/3o7absbD7PbTFQa0c8/giphy.gif", // surprised pikachu
  ],
}

interface GifPickerProps {
  onGifSelect: (gifUrl: string) => void
}

export function GifPicker({ onGifSelect }: GifPickerProps) {
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof GIF_CATEGORIES>("reactions")

  const handleGifSelect = (gifUrl: string) => {
    onGifSelect(gifUrl)
    setOpen(false)
  }

  const filteredGifs = GIF_CATEGORIES[selectedCategory]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <ImageIcon className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-4">
        <div className="space-y-4">
          <div>
            <Input
              placeholder="Search GIFs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mb-2"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex space-x-2">
            {Object.keys(GIF_CATEGORIES).map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(category as keyof typeof GIF_CATEGORIES)}
                className="capitalize"
              >
                {category}
              </Button>
            ))}
          </div>

          {/* GIF Grid */}
          <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
            {filteredGifs.map((gifUrl, index) => (
              <button
                key={index}
                onClick={() => handleGifSelect(gifUrl)}
                className="relative aspect-square overflow-hidden rounded-lg hover:opacity-80 transition-opacity"
              >
                <img
                  src={gifUrl || "/placeholder.svg"}
                  alt={`GIF ${index + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>

          {searchTerm && (
            <div className="text-center text-sm text-gray-500">
              Search functionality would connect to GIPHY API in production
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
