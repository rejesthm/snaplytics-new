import { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { authApi, type ProfileData } from '../../api/authApi'
import { useToast } from '../../components/ui/Toast'

const MAX_PHOTO_BYTES = 2 * 1024 * 1024

function getInitials(name: string) {
  if (!name) return '?'
  const parts = name.trim().split(' ').filter(Boolean)
  const first = parts[0]?.[0] || '?'
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return `${first}${last}`.toUpperCase()
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string) || '')
    reader.onerror = () => reject(new Error('Failed to read image.'))
    reader.readAsDataURL(file)
  })
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [nickname, setNickname] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [password, setPassword] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview)
      }
    }
  }, [photoPreview])

  useEffect(() => {
    let cancelled = false
    authApi.getProfile().then((res) => {
      if (cancelled) return
      if (res.success && res.user) {
        const parts = (res.user.name || '').split(' ')
        setFirstName(parts[0] || '')
        setLastName(parts.slice(1).join(' ') || '')
      }
      if (res.success && res.profile) {
        setProfile(res.profile)
        setNickname(res.profile.nickname || '')
        setPhoneNumber(res.profile.phone_number || '')
        setDateOfBirth(res.profile.date_of_birth?.slice(0, 10) || '')
      }
      setLoading(false)
    }).catch(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [])

  const initials = getInitials(user?.name || '')
  const fallbackSvg = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect fill="#165166" width="100%" height="100%"/><text x="50%" y="54%" font-size="48" text-anchor="middle" fill="white" font-family="sans-serif" dy=".1em">${initials}</text></svg>`)}`
  const avatarSrc = photoPreview || profile?.profile_photo_url || fallbackSvg

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const photoUrl = photoFile ? await fileToDataUrl(photoFile) : undefined
      const result = await authApi.updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        nickname: nickname.trim() || undefined,
        phone_number: phoneNumber.trim() || undefined,
        date_of_birth: dateOfBirth || undefined,
        ...(photoUrl && { profile_photo_url: photoUrl }),
        ...(password && { new_password: password }),
      })
      if (result.success) {
        showToast('Profile updated successfully', 'success')
        setPassword('')
        setPhotoFile(null)
        setPhotoPreview(null)
        const updated = await authApi.getProfile()
        if (updated.success && updated.user) {
          sessionStorage.setItem('user', JSON.stringify(updated.user))
          refreshUser()
        }
        if (updated.success && updated.profile) {
          setProfile(updated.profile)
        }
      } else {
        showToast(result.error || 'Failed to update', 'error')
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to update', 'error')
    } finally {
      setSaving(false)
    }
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_PHOTO_BYTES) {
      showToast('Photo must be 2MB or smaller.', 'error')
      return
    }
    setPhotoFile(file)
    setPhotoPreview((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev)
      return URL.createObjectURL(file)
    })
  }

  function clearPhoto() {
    setPhotoPreview((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev)
      return null
    })
    setPhotoFile(null)
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
        <p className="mt-4 text-heigen-primary font-semibold">Loading profile…</p>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        {/* Header with avatar */}
        <div className="bg-gradient-to-br from-heigen-secondary to-heigen-primary px-8 py-10">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative group">
              <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white/80 shadow-lg bg-heigen-secondary flex items-center justify-center">
                <img src={avatarSrc} alt="" className="w-full h-full object-cover" />
              </div>
              <label className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                <span className="text-white text-sm font-semibold">Change</span>
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
              </label>
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-2xl font-bold text-white">
                {firstName || lastName ? `${firstName} ${lastName}`.trim() : user?.name || 'Profile'}
              </h1>
              <p className="text-white/90 mt-1">{user?.email}</p>
              <span className="inline-block mt-3 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 text-white">
                {user?.role || 'STAFF'}
              </span>
            </div>
          </div>
          {(photoFile || photoPreview) && (
            <div className="mt-4 flex items-center gap-2 text-white/90 text-sm">
              <span>{photoFile?.name}</span>
              <button type="button" onClick={clearPhoto} className="underline hover:no-underline">
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <section>
            <h2 className="text-lg font-bold text-heigen-secondary mb-4">Personal Information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-heigen-secondary focus:border-transparent"
                  placeholder="First name"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Last Name</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-heigen-secondary focus:border-transparent"
                  placeholder="Last name"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg bg-gray-50 text-gray-600"
              />
              <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Nickname</label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-heigen-secondary focus:border-transparent"
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-heigen-secondary focus:border-transparent"
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-heigen-secondary focus:border-transparent"
              />
            </div>
          </section>

          <section>
            <h2 className="text-lg font-bold text-heigen-secondary mb-4">Security</h2>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">New Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-heigen-secondary focus:border-transparent"
                placeholder="Leave blank to keep current password"
              />
            </div>
          </section>

          <div className="pt-4">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-heigen-secondary text-white font-semibold hover:bg-heigen-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
