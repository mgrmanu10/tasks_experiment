import { loginUser } from '@/app/actions'

export default function Home() {
  const defaultUsername = `participant-XXX`

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 font-sans text-slate-800">
      <div className="w-full max-w-md bg-white rounded-lg shadow-sm border border-slate-200 p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">DATA AUDIT OFFICE</h1>
          <p className="text-sm text-slate-500 mt-2">Cognitive Validation Dossier</p>
        </div>
        
        <form action={loginUser} className="space-y-6">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-2">
              Participant ID
            </label>
            <input
              type="text"
              id="username"
              name="username"
              defaultValue={defaultUsername}
              required
              className="w-full px-4 py-3 rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-colors"
              placeholder="Enter your participant ID"
            />
          </div>
          
          <button
            type="submit"
            className="w-full bg-blue-700 hover:bg-blue-800 text-white font-medium py-3 px-4 rounded-md transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2"
          >
            Access System
          </button>
        </form>

        <div className="mt-8 text-center border-t border-slate-100 pt-6">
          <p className="text-xs text-slate-400 uppercase tracking-wider">
            Internal Use Only &bull; Secure Connection
          </p>
        </div>
      </div>
    </div>
  )
}
