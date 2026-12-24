"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import UPIPaymentBlock from '@/components/UPIPaymentBlock';
import BeltSelector, { BELT_NAMES } from '@/components/BeltSelector';
import { compressImageFile } from '@/utils/compressImage';


export default function AdmissionForm() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    dob: '',
    currentBelt: '',
    whatsappNumber: '',
    branch: '',
    category: 'Admission',
    transactionId: '',
    paymentScreenshot: '',
    profilePhotoUrl: ''
  });
  
  const belts = BELT_NAMES;
  const [branches, setBranches] = useState<{name: string, fee?: string, qrCodeUrl: string}[]>([]);
  const [qrCodeUrl, setQrCodeUrl] = useState('/qr.png');
  const [fee, setFee] = useState('0');
  const [baseFee, setBaseFee] = useState('2500');
  const [customQr, setCustomQr] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then((data: any) => {
        setBranches(data.branches || []);
        const linkConfig = data.registrationLinks?.find((l: any) => l.link === '/register/admission');
        if (linkConfig) {
          if (linkConfig.fee) {
            setFee(linkConfig.fee);
            setBaseFee(linkConfig.fee);
          }
          if (linkConfig.qrCodeUrl) setCustomQr(linkConfig.qrCodeUrl);
          if (linkConfig.branches && linkConfig.branches.length > 0) {
            setBranches(linkConfig.branches);
          }
        }
        if (data.formLocks?.admission === true || String(data.formLocks?.admission) === 'true') {
          setIsLocked(true);
        } else {
          setIsLocked(false);
        }
        setIsLoadingSettings(false);
      })
      .catch(() => setIsLoadingSettings(false));
  }, []);
  useEffect(() => {
    const selectedBranch = branches.find(b => b.name === formData.branch);
    
    if (!formData.branch) {
      setFee('0');
    } else if (selectedBranch && selectedBranch.fee) {
      setFee(selectedBranch.fee);
    } else {
      setFee(baseFee);
    }
    
    if (selectedBranch && selectedBranch.qrCodeUrl) {
      setQrCodeUrl(selectedBranch.qrCodeUrl);
    } else if (customQr) {
      setQrCodeUrl(customQr);
    } else {
      setQrCodeUrl('/qr.png');
    }
  }, [formData.branch, branches, baseFee, customQr]);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.currentBelt) {
      alert("Please select your current belt.");
      return;
    }
    if (formData.name && formData.age && formData.branch && formData.dob && formData.whatsappNumber && formData.currentBelt) {
      if (formData.whatsappNumber.length !== 10) {
        alert("WhatsApp number must be exactly 10 digits.");
        return;
      }

      const enteredAge = parseInt(formData.age);
      const birthYear = new Date(formData.dob).getFullYear();
      const currentYear = new Date().getFullYear();
      const calculatedAge = currentYear - birthYear;

      if (Math.abs(enteredAge - calculatedAge) > 2) {
        alert(`The entered age (${enteredAge}) does not match the Date of Birth (${formData.dob}). Please check your inputs.`);
        return;
      }

      setStep(2);
    } else {
      alert("Please fill all details.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.transactionId || formData.transactionId.length !== 12) {
      alert("Please enter a valid 12-digit UTR Number.");
      return;
    }
    if (!formData.paymentScreenshot) {
      alert("Please upload a payment screenshot.");
      return;
    }
    
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          appearingBelt: formData.currentBelt,
          belt: formData.currentBelt
        })
      });
      
      const data: any = await res.json();
      if (data.success) {
        alert(`Payment Successful! Registration submitted. Please wait for admin approval.`);
        window.location.href = "/";
      } else {
        alert("Failed to submit registration.");
      }
    } catch (error) {
      console.error(error);
      alert("An error occurred while submitting.");
    }
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      const rawFile = e.target.files[0];
      const file = await compressImageFile(rawFile);
      const uploadData = new FormData();
      uploadData.append('file', file);
      try {
        const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
        const data: any = await res.json();
        if (data.url) {
          setFormData(prev => ({ ...prev, paymentScreenshot: data.url }));
        } else {
          alert("Failed to upload screenshot.");
        }
      } catch (error) {
        console.error("Upload failed", error);
        alert("Failed to upload screenshot.");
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIsUploading(true);
      const rawFile = e.target.files[0];
      const file = await compressImageFile(rawFile, 600, 0.75);
      const uploadData = new FormData();
      uploadData.append('file', file);
      try {
        const res = await fetch('/api/upload', { method: 'POST', body: uploadData });
        const data: any = await res.json();
        if (data.url) {
          setFormData(prev => ({ ...prev, profilePhotoUrl: data.url }));
        } else {
          alert("Failed to upload profile photo.");
        }
      } catch (error) {
        console.error("Upload failed", error);
        alert("Failed to upload profile photo.");
      } finally {
        setIsUploading(false);
      }
    }
  };

  return (
    <div className="container animate-fade-in" style={{ padding: '4rem 2rem', maxWidth: '800px' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem' }}>
        <button 
          onClick={() => window.history.back()} 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            width: '40px', 
            height: '40px', 
            borderRadius: '50%', 
            background: 'rgba(255, 255, 255, 0.1)', 
            color: 'var(--text-main)', 
            border: 'none',
            cursor: 'pointer',
            marginRight: '1rem'
          }}
          title="Go Back"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        </button>
        <h1 className="text-primary" style={{ margin: 0, flex: 1, textAlign: 'center', paddingRight: '56px' }}>Academy Admission</h1>
      </div>
      
      <div className="card">
        {isLoadingSettings ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <h2 style={{ color: 'var(--text-muted)' }}>Loading...</h2>
          </div>
        ) : isLocked ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <h2 style={{ color: 'var(--danger-color, red)', marginBottom: '1rem' }}>Form Locked</h2>
            <p style={{ color: 'var(--text-muted)' }}>This form has not started yet or is currently closed. Please check back later.</p>
          </div>
        ) : step === 1 ? (
          <form onSubmit={handleNext}>
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--secondary)' }}>Step 1: Student Details</h3>
            
            <div className="form-group">
              <label>Select Branch</label>
              <select 
                value={formData.branch}
                onChange={(e) => setFormData({...formData, branch: e.target.value})}
                required
              >
                <option value="">-- Choose Preferred Branch --</option>
                {branches.map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label>Full Name</label>
              <input 
                type="text" 
                placeholder="Enter Student Name" 
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                required 
              />
            </div>

            <div className="form-group">
              <label>Date of Birth</label>
              <input 
                type="date" 
                value={formData.dob}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => {
                  const dobVal = e.target.value;
                  let calculatedAge = '';
                  if (dobVal) {
                    const birthDate = new Date(dobVal);
                    const today = new Date();
                    let ageNum = today.getFullYear() - birthDate.getFullYear();
                    const monthDiff = today.getMonth() - birthDate.getMonth();
                    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                      ageNum--;
                    }
                    if (!isNaN(ageNum) && ageNum >= 0) {
                      calculatedAge = String(ageNum);
                    }
                  }
                  setFormData({...formData, dob: dobVal, age: calculatedAge});
                }}
                required 
              />
            </div>

            <div className="form-group">
              <label>Age</label>
              <input 
                type="number" 
                placeholder="Auto-calculated from DOB" 
                min="3"
                value={formData.age}
                readOnly
                style={{ color: formData.age ? 'var(--text-main)' : 'var(--text-muted)', cursor: 'not-allowed' }}
                required 
              />
            </div>

            <div className="form-group">
              <label>Current Belt</label>
              <BeltSelector
                value={formData.currentBelt}
                onChange={(val) => setFormData({...formData, currentBelt: val})}
                required
              />
            </div>

            <div className="form-group">
              <label>Parent's WhatsApp Number</label>
              <input 
                type="tel" 
                placeholder="e.g. 9876543210" 
                value={formData.whatsappNumber}
                maxLength={10}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setFormData({...formData, whatsappNumber: val});
                }}
                style={{ 
                  borderColor: formData.whatsappNumber && formData.whatsappNumber.length < 10 ? '#ef4444' : 'var(--border-color)',
                  outlineColor: formData.whatsappNumber && formData.whatsappNumber.length < 10 ? '#ef4444' : ''
                }}
                required 
              />
              {formData.whatsappNumber && formData.whatsappNumber.length < 10 && (
                <span style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>Number must be exactly 10 digits</span>
              )}
            </div>

            <div className="form-group">
              <label>Profile Photo</label>
              <input 
                type="file" 
                accept="image/*"
                onChange={handleProfilePhotoUpload}
              />
              {formData.profilePhotoUrl && (
                <div style={{ marginTop: '1rem', border: '1px solid var(--border-color)', padding: '0.5rem', display: 'inline-block', borderRadius: '4px' }}>
                  <img src={formData.profilePhotoUrl} alt="Profile Photo Preview" style={{ height: '80px', width: '80px', objectFit: 'cover', borderRadius: '50%' }} />
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Admission Fees</label>
              <input type="text" value={`₹ ${fee}`} disabled style={{ color: 'var(--text-muted)' }} />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={isUploading}>
              {isUploading ? 'Uploading Image...' : 'Proceed to Payment'}
            </button>
          </form>
        ) : step === 2 ? (
          <form onSubmit={handleSubmit} style={{ textAlign: 'center' }}>
            <h3 style={{ marginBottom: '1.25rem', color: 'var(--secondary)' }}>Step 2: Payment Verification</h3>
            
            <UPIPaymentBlock 
              amount={fee} 
              qrCodeUrl={qrCodeUrl} 
              purpose="Academy Admission Fee" 
            />

            <div className="form-group" style={{ textAlign: 'left' }}>
              <label>UTR Number</label>
              <input 
                type="text" 
                placeholder="e.g., 123456789012" 
                value={formData.transactionId}
                maxLength={12}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setFormData({...formData, transactionId: val});
                }}
                style={{ 
                  borderColor: formData.transactionId && formData.transactionId.length !== 12 ? '#ef4444' : 'var(--border-color)',
                  outlineColor: formData.transactionId && formData.transactionId.length !== 12 ? '#ef4444' : ''
                }}
                required 
              />
              {formData.transactionId && formData.transactionId.length !== 12 && (
                <span style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '4px', display: 'block' }}>UTR number must be exactly 12 digits</span>
              )}
            </div>

            <div className="form-group" style={{ textAlign: 'left', marginBottom: '2rem' }}>
              <label>Payment Screenshot</label>
              <input 
                type="file" 
                accept="image/*"
                onChange={handleScreenshotUpload}
                required
              />
              {formData.paymentScreenshot && (
                <div style={{ marginTop: '1rem', border: '1px solid var(--border-color)', padding: '0.5rem', display: 'inline-block', borderRadius: '4px' }}>
                  <img src={formData.paymentScreenshot} alt="Payment Screenshot Preview" style={{ height: '80px', objectFit: 'contain' }} />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setStep(1)}>
                Back
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={isUploading}>
                {isUploading ? 'Uploading Image...' : 'Submit Registration'}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
