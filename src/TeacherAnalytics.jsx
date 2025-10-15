import React, { useEffect, useState } from 'react';
import axios from '../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LineChart, Line, Legend } from 'recharts';

const TeacherAnalytics = () => {
  const [submissionData, setSubmissionData] = useState([]);
  const [studentData, setStudentData] = useState([]);

  useEffect(() => {
    axios.get('/analytics/teacher/')
      .then((res) => {
        setSubmissionData(res.data.submission_counts);
        setStudentData(res.data.student_performance);
      })
      .catch((err) => console.error('Analytics fetch error:', err));
  }, []);

  return (
    <div className="p-4 space-y-8">
      <h2 className="text-2xl font-bold mb-4 text-blue-700">📊 Teacher Analytics Dashboard</h2>

      {/* 1️⃣ Submissions per Assignment */}
      <div className="bg-white p-4 rounded-2xl shadow-md">
        <h3 className="text-xl font-semibold mb-2">Number of Submissions per Assignment</h3>
        <BarChart width={600} height={300} data={submissionData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="title" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="total_submissions" fill="#3b82f6" />
        </BarChart>
      </div>

      {/* 2️⃣ Student-wise Average Score */}
      <div className="bg-white p-4 rounded-2xl shadow-md">
        <h3 className="text-xl font-semibold mb-2">Student-wise Performance Trend</h3>
        <LineChart width={600} height={300} data={studentData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="submission__student__username" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="avg_score" stroke="#16a34a" />
        </LineChart>
      </div>
    </div>
  );
};

export default TeacherAnalytics;
