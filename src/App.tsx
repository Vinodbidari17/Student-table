import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import './App.css'

type Student = {
  id: number
  name: string
  email: string
  age: number
}

type FormState = {
  name: string
  email: string
  age: string
}

type FormErrors = Partial<Record<keyof FormState, string>>

const INITIAL_DATA: Student[] = [
  { id: 1, name: 'Alice Johnson', email: 'alice@example.com', age: 20 },
  { id: 2, name: 'Brian Smith', email: 'brian@example.com', age: 22 },
  { id: 3, name: 'Catherine Lee', email: 'catherine@example.com', age: 19 },
]

function App() {
  const [students, setStudents] = useState<Student[]>(INITIAL_DATA)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<FormState>({ name: '', email: '', age: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const [editingId, setEditingId] = useState<number | null>(null)
  const [filterText, setFilterText] = useState('')
  const [exportScope, setExportScope] = useState<'all' | 'filtered'>('filtered')
  const [activeView, setActiveView] = useState<'add' | 'list'>('add')

  // Simulated initial loading state
  useEffect(() => {
    const timeout = setTimeout(() => setLoading(false), 800)
    return () => clearTimeout(timeout)
  }, [])

  const filteredStudents = useMemo(() => {
    const text = filterText.trim().toLowerCase()
    if (!text) return students
    return students.filter((s) => {
      return (
        s.name.toLowerCase().includes(text) ||
        s.email.toLowerCase().includes(text)
      )
    })
  }, [students, filterText])

  const resetForm = () => {
    setForm({ name: '', email: '', age: '' })
    setErrors({})
    setEditingId(null)
  }

  const validate = (state: FormState): FormErrors => {
    const newErrors: FormErrors = {}

    if (!state.name.trim()) {
      newErrors.name = 'Name is required'
    }
    if (!state.email.trim()) {
      newErrors.email = 'Email is required'
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(state.email)) {
        newErrors.email = 'Email format is invalid'
      }
    }
    if (!state.age.trim()) {
      newErrors.age = 'Age is required'
    } else {
      const ageNumber = Number(state.age)
      if (!Number.isInteger(ageNumber) || ageNumber <= 0) {
        newErrors.age = 'Age must be a positive whole number'
      }
    }

    return newErrors
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ): void => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const validationErrors = validate(form)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const ageNumber = Number(form.age)

    if (editingId === null) {
      const nextId =
        students.length > 0
          ? Math.max(...students.map((s) => s.id)) + 1
          : 1
      const newStudent: Student = {
        id: nextId,
        name: form.name.trim(),
        email: form.email.trim(),
        age: ageNumber,
      }
      setStudents((prev) => [...prev, newStudent])
    } else {
      setStudents((prev) =>
        prev.map((s) =>
          s.id === editingId
            ? {
                ...s,
                name: form.name.trim(),
                email: form.email.trim(),
                age: ageNumber,
              }
            : s,
        ),
      )
    }
    resetForm()
  }

  const handleEdit = (student: Student) => {
    setEditingId(student.id)
    setForm({
      name: student.name,
      email: student.email,
      age: String(student.age),
    })
    setErrors({})
    setActiveView('add')
  }

  const handleDelete = (id: number) => {
    const student = students.find((s) => s.id === id)
    if (!student) return

    const confirmed = window.confirm(
      `Are you sure you want to delete ${student.name}?`,
    )
    if (!confirmed) return

    setStudents((prev) => prev.filter((s) => s.id !== id))

    if (editingId === id) {
      resetForm()
    }
  }

  const handleExport = () => {
    const dataToExport =
      exportScope === 'all' ? students : filteredStudents

    if (dataToExport.length === 0) {
      alert('There is no data to export for the selected scope.')
      return
    }

    const rows = dataToExport.map(({ id, ...rest }) => rest)
    const worksheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Students')

    const wbout = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array',
    })
    const blob = new Blob([wbout], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    saveAs(blob, 'students.xlsx')
  }

  if (loading) {
    return (
      <div className="app-shell">
        <div className="loading-card">
          <div className="spinner" aria-hidden="true" />
          <p>Loading students…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Students Table</h1>
        </div>
        <nav className="tabs">
          <button
            type="button"
            className={
              activeView === 'add' ? 'tab active' : 'tab'
            }
            onClick={() => setActiveView('add')}
          >
            Add Student
          </button>
          <button
            type="button"
            className={
              activeView === 'list' ? 'tab active' : 'tab'
            }
            onClick={() => setActiveView('list')}
          >
            Student List
          </button>
        </nav>
      </header>

      <main className="app-main">
        {activeView === 'add' && (
          <section className="panel">
            <h2 className="panel-title">
              {editingId === null ? 'Add Student' : 'Edit Student'}
            </h2>
            <form className="form" onSubmit={handleSubmit} noValidate>
              <div className="form-row">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                />
                {errors.name && (
                  <p className="error-text">{errors.name}</p>
                )}
              </div>

              <div className="form-row">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                />
                {errors.email && (
                  <p className="error-text">{errors.email}</p>
                )}
              </div>

              <div className="form-row">
                <label htmlFor="age">Age</label>
                <input
                  id="age"
                  name="age"
                  type="number"
                  min={1}
                  value={form.age}
                  onChange={handleChange}
                  placeholder="Enter age"
                />
                {errors.age && (
                  <p className="error-text">{errors.age}</p>
                )}
              </div>

              <div className="form-actions">
                <button type="submit" className="btn primary">
                  {editingId === null ? 'Add Student' : 'Save Changes'}
                </button>
                {editingId !== null && (
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
        )}

        {activeView === 'list' && (
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">Student List</h2>
                <p className="panel-subtitle">
                  {filteredStudents.length} of {students.length} students
                  shown
                </p>
              </div>

              <div className="toolbar">
                <div className="search-group">
                  <label className="sr-only" htmlFor="search">
                    Search students
                  </label>
                  <input
                    id="search"
                    type="text"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Search by name or email"
                  />
                </div>

                <div className="export-group">
                  <select
                    value={exportScope}
                    onChange={(e) =>
                      setExportScope(e.target.value as 'all' | 'filtered')
                    }
                  >
                    <option value="filtered">Export filtered rows</option>
                    <option value="all">Export all data</option>
                  </select>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={handleExport}
                  >
                    Download Excel
                  </button>
                </div>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="students-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Age</th>
                    <th className="actions-column">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="empty-state">
                        No students match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((student) => (
                      <tr key={student.id}>
                        <td>{student.name}</td>
                        <td>{student.email}</td>
                        <td>{student.age}</td>
                        <td className="actions-column">
                          <button
                            type="button"
                            className="btn small"
                            onClick={() => handleEdit(student)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn small destructive"
                            onClick={() => handleDelete(student.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
