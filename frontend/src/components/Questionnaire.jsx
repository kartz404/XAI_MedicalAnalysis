import React, { useState } from 'react';
import { ArrowRight, UserCircle, Calendar, HeartPulse } from 'lucide-react';
import Input from './ui/Input';
import Button from './ui/Button';
import Select from './ui/Select';
import Textarea from './ui/Textarea';

const Questionnaire = ({ onNext }) => {
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    symptoms: '',
    history: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onNext(formData);
  };

  return (
    <div className="premium-glass max-w-2xl mx-auto p-8 md:p-12 rounded-[2rem] border border-white/10 shadow-2xl shadow-black/30">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500/20 to-teal-500/20 text-sky-400 mb-6 border border-white/5 shadow-inner">
          <UserCircle size={32} />
        </div>
        <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">Patient Details</h2>
        <p className="text-slate-400">Help the AI understand who the report belongs to.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        <div className="grid grid-cols-2 gap-6">
          <Input
            label="Age"
            name="age"
            type="number"
            icon={Calendar}
            value={formData.age}
            onChange={handleChange}
            placeholder="Years"
            required
          />
          <Select
            label="Gender"
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            required
          >
            <option value="">Select Gender...</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </Select>
        </div>

        <Textarea
          label="Current Symptoms"
          name="symptoms"
          icon={HeartPulse}
          value={formData.symptoms}
          onChange={handleChange}
          placeholder="E.g., High fever, persistent cough, fatigue..."
          rows="3"
          required
        />

        <Textarea
          label="Medical History (Optional)"
          name="history"
          value={formData.history}
          onChange={handleChange}
          placeholder="E.g., Type 2 Diabetes, Hypertension, Penicillin Allergy..."
          rows="3"
        />

        <Button type="submit" className="w-full mt-4">
          <span>Next Step</span>
          <ArrowRight size={18} />
        </Button>

      </form>
    </div>
  );
};

export default Questionnaire;
