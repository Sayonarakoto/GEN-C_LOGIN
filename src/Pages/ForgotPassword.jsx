import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/client";
import { Form, Button, Spinner, Alert, InputGroup } from "react-bootstrap";
import {
  ArrowBack,
  EmailOutlined,
  LockReset,
  MarkEmailReadOutlined,
  ScienceOutlined,
} from "@mui/icons-material";

import useToastService from '../hooks/useToastService';
import '../Pages/Auth.css';
import './ForgotPassword.css';

const ROLE_LABELS = {
  student: 'Student',
  faculty: 'Faculty / HOD',
  librarian: 'Librarian',
};

const ForgotPassword = () => {
  const toast = useToastService(); // Initialize toast service
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get('role')?.trim().toLowerCase() || '';
  const isAdminRecovery = requestedRole === 'admin';
  const role = Object.keys(ROLE_LABELS).includes(requestedRole) ? requestedRole : '';
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState('');
  const [devOtp, setDevOtp] = useState('');

  const sendResetLink = async (emailToSend) => {
    if (!isValidEmail(emailToSend)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/forgot-password', {
        email: emailToSend,
        ...(role ? { role } : {}),
      });
      setSubmitted(true);
      // Non-production responses include the code so you can test without an inbox
      if (response.data?.otp) setDevOtp(response.data.otp);
    } catch (err) {
      console.error(err);
      const errorMessage = err.response?.data?.message || "Something went wrong. Please try again later.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault(); // Prevent default form submission
    await sendResetLink(email);
  };

  const handleResendEmail = async () => {
    await sendResetLink(email);
  };

  const testResetPath = `/reset-password/${devOtp}${role ? `?role=${encodeURIComponent(role)}` : ''}`;

  // Basic email regex
  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  return (
    <div className="auth-page-wrapper recovery-page">
      <section className="auth-container recovery-card" aria-labelledby="recovery-title">
        <div className="recovery-heading">
          <div className="recovery-icon" aria-hidden="true">
            {submitted ? <MarkEmailReadOutlined /> : <LockReset />}
          </div>
          <p className="recovery-eyebrow">ACCOUNT RECOVERY</p>
          <h1 id="recovery-title" className="recovery-title">
            {isAdminRecovery ? 'Admin password help' : submitted ? 'Check your inbox' : 'Forgot your password?'}
          </h1>
          <p className="recovery-description">
            {isAdminRecovery
              ? 'Password recovery is not available for Admin accounts. Please contact your system administrator.'
              : submitted
                ? 'Reset codes expire after 10 minutes. Check your spam folder if the email does not arrive.'
                : `Enter the email address for your ${role ? ROLE_LABELS[role] + ' ' : ''}account. We'll send a reset code if it matches.`}
          </p>
        </div>

        {isAdminRecovery ? (
          <Button as={Link} to="/admin" variant="secondary" className="w-100 recovery-primary-action" size="lg">
            <ArrowBack aria-hidden="true" />
            Back to Admin Sign In
          </Button>
        ) : !submitted ? (
          <Form onSubmit={handleSubmit} className="recovery-form">
            <Form.Group className="mb-3" controlId="formEmail">
              <Form.Label>Email address</Form.Label>
              <InputGroup className="recovery-email-input">
                <InputGroup.Text aria-hidden="true">
                  <EmailOutlined />
                </InputGroup.Text>
                <Form.Control
                  type="email"
                  placeholder="name@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                />
              </InputGroup>
            </Form.Group>

            <Button
              variant="primary"
              type="submit"
              disabled={loading || !email}
              className="w-100 recovery-primary-action"
              size="lg"
            >
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" /> Sending...
                </>
              ) : (
                <>
                  <LockReset aria-hidden="true" />
                  Send reset link
                </>
              )}
            </Button>
            <p className="recovery-footnote">The reset code expires after 10 minutes.</p>
          </Form>
        ) : (
          <div className="recovery-result">
            <Alert variant="success" className="recovery-success" role="status">
              <MarkEmailReadOutlined aria-hidden="true" />
              <span>
                If an account with this address exists, you’ll receive a reset code and link shortly.
              </span>
            </Alert>
            {devOtp && (
              <Alert variant="warning" className="recovery-test-code">
                <div className="recovery-test-heading">
                  <ScienceOutlined aria-hidden="true" />
                  <strong>Local test code</strong>
                </div>
                <p>Use this code to open the password reset form.</p>
                <code className="recovery-otp">{devOtp}</code>
                <Button size="sm" variant="dark" onClick={() => navigate(testResetPath)}>
                  Open reset form
                </Button>
              </Alert>
            )}
            <p className="recovery-resend-hint">Didn’t receive it? Check your spam folder or request another email.</p>
            <Button
              variant="outline-primary"
              onClick={handleResendEmail}
              disabled={loading}
              className="w-100 recovery-primary-action"
              size="lg"
            >
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" /> Resending...
                </>
              ) : (
                "Resend email"
              )}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
};

export default ForgotPassword;