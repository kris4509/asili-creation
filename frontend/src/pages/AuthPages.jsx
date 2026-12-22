import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
      navigate('/account')
    } catch {
      setError('Invalid username or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-5 py-20 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.24em] text-earth">Account</p>
        <h1 className="font-serif text-4xl text-charcoal">Sign In</h1>
      </div>

      <form onSubmit={handleSubmit} className="border border-sand bg-ivory-dark/40 p-8 space-y-5">
        {error && <p className="text-sm text-earth">{error}</p>}
        <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
          Username
          <input
            required
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
          />
        </label>
        <label className="block space-y-1.5 text-xs uppercase tracking-[0.14em] text-earth">
          Password
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-ivory border border-sand px-3.5 py-2.5 text-sm text-charcoal normal-case tracking-normal focus:outline-none focus:border-charcoal"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-espresso text-ivory py-3.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-gold hover:text-espresso-ink transition-editorial disabled:opacity-60"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
        <p className="text-xs text-center text-charcoal-soft">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-earth underline underline-offset-4">
            Create one (optional)
          </Link>
        </p>
      </form>
    </div>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    username: '',
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(form)
      navigate('/account')
    } catch (err) {
      setError(JSON.stringify(err.response?.data || 'Registration failed.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto px-5 py-20 space-y-8">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.24em] text-earth">Optional Account</p>
        <h1 className="font-serif text-4xl text-charcoal">Create Account</h1>
      </div>

      <form onSubmit={handleSubmit} className="border border-sand bg-ivory-dark/40 p-8 space-y-4">
        {error && <p className="text-sm text-earth break-words">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
            First Name
            <input
              type="text"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="w-full bg-ivory border border-sand px-3 py-2 text-sm text-charcoal normal-case tracking-normal"
            />
          </label>
          <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
            Last Name
            <input
              type="text"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="w-full bg-ivory border border-sand px-3 py-2 text-sm text-charcoal normal-case tracking-normal"
            />
          </label>
        </div>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Username *
          <input
            required
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="w-full bg-ivory border border-sand px-3 py-2 text-sm text-charcoal normal-case tracking-normal"
          />
        </label>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Phone Number
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full bg-ivory border border-sand px-3 py-2 text-sm text-charcoal normal-case tracking-normal"
          />
        </label>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Email (Optional)
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full bg-ivory border border-sand px-3 py-2 text-sm text-charcoal normal-case tracking-normal"
          />
        </label>
        <label className="block space-y-1 text-xs uppercase tracking-[0.14em] text-earth">
          Password (min 8 characters) *
          <input
            required
            minLength={8}
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full bg-ivory border border-sand px-3 py-2 text-sm text-charcoal normal-case tracking-normal"
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-espresso text-ivory py-3.5 rounded-[2px] text-[11px] uppercase tracking-[0.18em] font-medium hover:bg-gold hover:text-espresso-ink transition-editorial disabled:opacity-60"
        >
          {loading ? 'Creating...' : 'Create Account'}
        </button>
        <p className="text-xs text-center text-charcoal-soft">
          Already registered?{' '}
          <Link to="/login" className="text-earth underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}
