import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function SurveyPage() {
  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-bold text-heigen-secondary mb-4">Survey Form</h1>
      <p className="text-gray-600 mb-6">
        The survey form allows staff to record customer feedback and booking information.
        This page can be expanded with the full survey functionality from the original app.
      </p>
      <div className="bg-white rounded-xl shadow-md p-6">
        <p className="text-gray-500 text-sm">Survey form content will be implemented here.</p>
        <Link to="/staff" className="inline-block mt-4 text-heigen-secondary font-semibold hover:underline">
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
