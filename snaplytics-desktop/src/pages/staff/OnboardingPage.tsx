import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { authApi } from '../../api/authApi'

const MAX_PHOTO_BYTES = 2 * 1024 * 1024

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string) || '')
    reader.onerror = () => reject(new Error('Failed to read image.'))
    reader.readAsDataURL(file)
  })
}

export default function OnboardingPage() {
  const { user, setNeedsProfileSetup } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [firstName, setFirstName] = useState(user?.name?.split(' ')[0] || '')
  const [lastName, setLastName] = useState(user?.name?.split(' ').slice(1).join(' ') || '')
  const [nickname, setNickname] = useState('')
  const [phone, setPhone] = useState('')
  const [dob, setDob] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_PHOTO_BYTES) {
      setError('Photo must be 2MB or smaller.')
      return
    }
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setError('')
  }

  async function handleFinish() {
    setError('')
    setSaving(true)
    try {
      const photoUrl = photoFile ? await fileToDataUrl(photoFile) : undefined
      const payload: any = {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        ...(nickname && { nickname }),
        ...(phone && { phone_number: phone }),
        ...(dob && { date_of_birth: dob }),
        ...(photoUrl && { profile_photo_url: photoUrl }),
        ...(password && { new_password: password }),
      }
      const result = await authApi.updateProfile(payload)
      if (result.success) {
        setNeedsProfileSetup(false)
        sessionStorage.setItem('needsProfileSetup', 'false')
        navigate('/staff')
      } else {
        setError(result.error || 'Failed to update profile')
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const steps = [
    { title: 'Profile Info', content: (
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">First Name</label>
          <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-4 py-2 border rounded-md" required />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Last Name</label>
          <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-4 py-2 border rounded-md" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Nickname</label>
          <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} className="w-full px-4 py-2 border rounded-md" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Phone</label>
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-2 border rounded-md" />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Date of Birth</label>
          <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full px-4 py-2 border rounded-md" />
        </div>
      </div>
    )},
    { title: 'Photo', content: (
      <div className="space-y-4">
        <p className="text-sm text-gray-600">Email: {user?.email || 'New staff account'}</p>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Profile Photo</label>
          <input type="file" accept="image/*" onChange={handlePhotoChange} className="w-full" />
          {photoPreview && <img src={photoPreview} alt="Preview" className="mt-2 w-24 h-24 rounded-full object-cover" />}
        </div>
      </div>
    )},
    { title: 'Password', content: (
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">New Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-2 border rounded-md" placeholder="Optional" />
        </div>
      </div>
    )},
  ]

  return (
    <div className="max-w-md mx-auto p-8">
      <h1 className="text-2xl font-bold text-heigen-secondary mb-2">Complete Your Profile</h1>
      <p className="text-gray-600 mb-8">Set up your staff account to get started.</p>
      <div className="flex gap-2 mb-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`w-3 h-3 rounded-full ${i === step ? 'bg-heigen-secondary' : 'bg-gray-300'}`} />
        ))}
      </div>
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        {steps[step].content}
      </div>
      <div className="flex gap-3">
        <button
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
          className="flex-1 py-2 rounded-lg bg-gray-200 font-semibold disabled:opacity-50"
        >
          Previous
        </button>
        {step < 2 ? (
          <button onClick={() => setStep(step + 1)} className="flex-1 py-2 rounded-lg bg-heigen-secondary text-white font-semibold">
            Next
          </button>
        ) : (
          <button onClick={handleFinish} disabled={saving} className="flex-1 py-2 rounded-lg bg-heigen-secondary text-white font-semibold">
            {saving ? 'Saving…' : 'Finish'}
          </button>
        )}
      </div>
    </div>
  )
}
