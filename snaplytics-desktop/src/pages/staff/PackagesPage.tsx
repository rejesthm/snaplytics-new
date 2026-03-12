import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../../api/apiClient'
import type { Category } from '../../api/types'

const FALLBACK_IMG =
  'https://api.builder.io/api/v1/image/assets/TEMP/c85bfb6836c45dfd4826c29c28b7e2b3c390cf02?width=648'
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string) || '')
    reader.onerror = () => reject(new Error('Failed to read image file.'))
    reader.readAsDataURL(file)
  })
}

interface CategoryWithCount {
  id: number | null
  name: string
  image: string
  packageCount: number
}

export default function PackagesPage() {
  const [categories, setCategories] = useState<CategoryWithCount[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CategoryWithCount | null>(null)
  const [createName, setCreateName] = useState('')
  const [editName, setEditName] = useState('')
  const [createImage, setCreateImage] = useState<File | null>(null)
  const [editImage, setEditImage] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  const loadCategories = useCallback(async () => {
    setLoading(true)
    try {
      const catRes = await apiClient.categories.list()
      const categoryList = Array.isArray(catRes) ? catRes : (catRes as any)?.results || []
      const map = new Map<string, CategoryWithCount>()
      for (const c of categoryList) {
        const name = String((c as any).name || '').trim()
        if (!name) continue
        map.set(name.toLowerCase(), {
          id: (c as any).id,
          name,
          image: (c as any).image_url || '',
          packageCount: (c as any).package_count ?? (c as any).packageCount ?? 0,
        })
      }
      setCategories(Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)))
    } catch (err) {
      console.error('Failed to load categories:', err)
      setCategories([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  useEffect(() => {
    window.addEventListener('staff-refresh', loadCategories)
    return () => window.removeEventListener('staff-refresh', loadCategories)
  }, [loadCategories])

  function handleCreateImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_UPLOAD_BYTES) {
      alert('Photo must be 2MB or smaller.')
      return
    }
    setCreateImage(file)
  }

  function handleEditImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > MAX_UPLOAD_BYTES) {
      alert('Photo must be 2MB or smaller.')
      return
    }
    setEditImage(file)
  }

  async function handleCreate() {
    if (!createName.trim()) {
      alert('Please enter a category name.')
      return
    }
    setSaving(true)
    try {
      const imageUrl = createImage ? await fileToDataUrl(createImage) : undefined
      await apiClient.categories.create({ name: createName.trim(), image_url: imageUrl })
      setShowCreateModal(false)
      setCreateName('')
      setCreateImage(null)
      await loadCategories()
      navigate(`/staff/packages/list?category=${encodeURIComponent(createName.trim())}`)
    } catch (err: any) {
      alert('Failed to create category: ' + err?.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit() {
    if (!editingCategory) return
    if (!editingCategory.id) {
      alert('This category needs to be recreated to support independent category photo.')
      return
    }
    if (!editName.trim()) {
      alert('Please enter a category name.')
      return
    }
    setSaving(true)
    try {
      const imageUrl = editImage ? await fileToDataUrl(editImage) : undefined
      await apiClient.categories.update(editingCategory.id, {
        name: editName.trim(),
        ...(imageUrl ? { image_url: imageUrl } : {}),
      })
      setShowEditModal(false)
      setEditingCategory(null)
      setEditImage(null)
      await loadCategories()
    } catch (err: any) {
      alert('Failed to update category: ' + err?.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!editingCategory) return
    if (!editingCategory.id) {
      alert('This category cannot be deleted until it is recreated in Categories.')
      return
    }
    if (!confirm(`Delete category "${editingCategory.name}" and all packages inside it?`)) return
    setSaving(true)
    try {
      const pkgRes = await apiClient.packages.list({ category: editingCategory.name })
      const packages = Array.isArray(pkgRes) ? pkgRes : (pkgRes as any)?.results || []
      await Promise.all(packages.map((p: any) => apiClient.packages.remove(p.id)))
      await apiClient.categories.remove(editingCategory.id)
      setShowEditModal(false)
      setEditingCategory(null)
      await loadCategories()
    } catch (err: any) {
      alert('Failed to delete category: ' + err?.message)
    } finally {
      setSaving(false)
    }
  }

  function openEdit(cat: CategoryWithCount) {
    setEditingCategory(cat)
    setEditName(cat.name)
    setEditImage(null)
    setShowEditModal(true)
  }

  return (
    <div className="p-7">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-heigen-secondary rounded-full animate-spin" />
          <p className="text-heigen-primary font-semibold text-sm">Loading categories…</p>
        </div>
      ) : (
        <div className="grid gap-5 max-w-[1029px] mx-auto grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
          {categories.map((cat) => (
            <div
              key={cat.name}
              className="flex flex-col rounded-2xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow"
            >
              <div
                onClick={() => navigate(`/staff/packages/list?category=${encodeURIComponent(cat.name)}`)}
                className="cursor-pointer"
              >
                <img
                  src={cat.image || FALLBACK_IMG}
                  alt={cat.name}
                  className="w-full h-[156px] object-cover rounded-t-2xl"
                  onError={(e) => (e.currentTarget.src = FALLBACK_IMG)}
                />
              </div>
              <div className="flex items-center p-3 bg-white">
                <div className="flex-1 text-center">
                  <p className="text-heigen-primary font-bold text-base">{cat.name}</p>
                  <p className="text-gray-500 text-xs">{cat.packageCount} package(s)</p>
                </div>
                <button
                  onClick={() => openEdit(cat)}
                  className="flex-shrink-0 p-2 hover:bg-gray-100 rounded"
                >
                  ✎
                </button>
              </div>
            </div>
          ))}
          <button
            onClick={() => { setShowCreateModal(true); setCreateName(''); setCreateImage(null) }}
            className="flex flex-col items-center justify-center rounded-2xl border-4 border-dashed border-cyan-200 h-[224px] hover:border-cyan-300 transition-colors"
          >
            <p className="text-cyan-300 font-bold text-base">CREATE CATEGORY</p>
          </button>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-[324px] space-y-4 shadow-xl">
            <div className="flex justify-between">
              <h4 className="text-heigen-primary font-bold text-base">Create Category</h4>
              <button onClick={() => setShowCreateModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <input
              type="text"
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              placeholder="Enter Category Name"
              className="w-full border border-gray-400 rounded-md px-3 py-2 text-xs"
            />
            <div className="flex items-center gap-1">
              <label className="flex items-center justify-center h-[31px] px-4 rounded-md shadow cursor-pointer bg-amber-100 hover:bg-amber-200 border border-gray-200">
                <span className="text-heigen-primary text-xs font-semibold">Upload a Photo</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleCreateImage} />
              </label>
              <span className="text-gray-500 text-xs">{createImage?.name || 'photo.png'}</span>
            </div>
            <p className="text-gray-500 text-[11px]">Max photo size: 2MB</p>
            <div className="flex justify-end gap-1">
              <button onClick={() => setShowCreateModal(false)} className="rounded-full border border-heigen-secondary text-heigen-secondary text-xs h-[30px] px-6">
                Discard
              </button>
              <button onClick={handleCreate} disabled={saving} className="rounded-full bg-heigen-secondary text-white text-xs h-[30px] px-6">
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingCategory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-[324px] space-y-4 shadow-xl">
            <div className="flex justify-between">
              <h4 className="text-heigen-primary font-bold text-base">Edit Category</h4>
              <button onClick={() => { setShowEditModal(false); setEditingCategory(null) }} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Enter Category Name"
              className="w-full border border-gray-400 rounded-md px-3 py-2 text-xs"
            />
            <div className="flex items-center gap-1">
              <label className="flex items-center justify-center h-[31px] px-4 rounded-md shadow cursor-pointer bg-amber-100 hover:bg-amber-200 border border-gray-200">
                <span className="text-heigen-primary text-xs font-semibold">Upload a Photo</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleEditImage} />
              </label>
              <span className="text-gray-500 text-xs">{editImage?.name || 'photo.png'}</span>
            </div>
            <p className="text-gray-500 text-[11px]">Max photo size: 2MB</p>
            <div className="flex justify-between items-end">
              <button onClick={handleDelete} disabled={saving} className="rounded-full bg-red-500 text-white text-xs h-[30px] px-6">
                Delete
              </button>
              <div className="flex gap-1">
                <button onClick={() => { setShowEditModal(false); setEditingCategory(null) }} className="rounded-full border border-heigen-secondary text-heigen-secondary text-xs h-[30px] px-6">
                  Discard
                </button>
                <button onClick={handleEdit} disabled={saving} className="rounded-full bg-heigen-secondary text-white text-xs h-[30px] px-6">
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
