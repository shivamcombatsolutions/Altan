import { useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { Icon } from "@iconify/react";
import { MapPin } from "lucide-react";

// ── static profile data ──────────────────────────────────────────────────────

const PROFILE = {
  fullName:    "James Dalton",
  jobTitle:    "Senior Civil Engineer",
  location:    "Melbourne, VIC, Australia",
  email:       "j.dalton@atlanengineering.com",
  phone:       "+61 3 9123 4567",
  role:        "Staff Engineer",
  memberSince: "Jan 2022",
  avatarUrl:   "",
};

const ROLE_OPTIONS = ["Staff Engineer", "Senior Engineer", "Manager", "Admin"];

const labelSx = {
  textTransform: "uppercase" as const,
  letterSpacing: "0.06em",
  display: "block",
  mb: 0.75,
};

export default function SystemSettingsPage() {
  const [fullName, setFullName]  = useState(PROFILE.fullName);
  const [email, setEmail]        = useState(PROFILE.email);
  const [phone, setPhone]        = useState(PROFILE.phone);
  const [jobTitle, setJobTitle]  = useState(PROFILE.jobTitle);
  const [role, setRole]          = useState(PROFILE.role);
  const [emailNotif, setEmailNotif] = useState(true);
  const [systemAlerts, setSystemAlerts] = useState(true);
  const [saved, setSaved]        = useState(false);

  const initials = fullName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column" }}>
      <Box sx={{ flexGrow: 1 }}>
        <Stack spacing={1.5}>

          {saved && (
            <Alert severity="success" variant="filled" sx={{ borderRadius: 2 }}>
              Profile settings saved successfully.
            </Alert>
          )}

          {/* ── Profile header card ── */}
          <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <CardContent sx={{ p: { xs: 1.5, md: 2 }, "&:last-child": { pb: { xs: 1.5, md: 2 } } }}>
              <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }}
                spacing={2} justifyContent="space-between">

                {/* Avatar + name */}
                <Stack direction="row" spacing={2} alignItems="center">
                  <Box sx={{ position: "relative", flexShrink: 0 }}>
                    <Avatar sx={{ width: 72, height: 72, fontSize: "1.3rem", fontWeight: 700,
                      bgcolor: "#1d4ed8", border: "3px solid #e0e7ff" }}>
                      {initials}
                    </Avatar>
                    <Box sx={{ position: "absolute", bottom: 1, right: 1, width: 22, height: 22,
                      borderRadius: "50%", bgcolor: "primary.main", display: "flex",
                      alignItems: "center", justifyContent: "center",
                      border: "2px solid white", cursor: "pointer" }}>
                      <Icon icon="eva:camera-outline" width={12} color="white" />
                    </Box>
                  </Box>
                  <Box>
                    <Typography variant="h6" fontWeight={800} mb={0.25}>{fullName}</Typography>
                    <Typography variant="subtitle2" color="primary.main" fontWeight={600} mb={0.5}>
                      {jobTitle}
                    </Typography>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <MapPin size={12} color="#9ca3af" />
                      <Typography variant="caption" color="text.secondary">{PROFILE.location}</Typography>
                    </Stack>
                  </Box>
                </Stack>

                {/* Status badge */}
                <Stack alignItems={{ xs: "flex-start", sm: "flex-end" }} spacing={0.5}>
                  <Chip label="ACTIVE ACCOUNT" size="small"
                    sx={{ bgcolor: "#ecfdf5", color: "#15803d", fontWeight: 800,
                      fontSize: "0.65rem", letterSpacing: "0.06em", borderRadius: 1, height: 22 }} />
                  <Typography variant="caption" color="text.secondary">
                    Member since {PROFILE.memberSince}
                  </Typography>
                </Stack>
              </Stack>
            </CardContent>
          </Card>

          {/* ── Two column layout ── */}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 1.5 }}>

            {/* LEFT: Personal Information */}
            <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
              <CardContent sx={{ p: { xs: 1.5, md: 2 }, "&:last-child": { pb: { xs: 1.5, md: 2 } } }}>
                <Stack spacing={1.5}>

                  <Stack direction="row" alignItems="center" spacing={1}
                    sx={{ pb: 1.5, borderBottom: "1px solid", borderColor: "divider" }}>
                    <Icon icon="eva:person-outline" width={18} color="#1a47b8" />
                    <Typography variant="subtitle2" fontWeight={700}
                      sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                      Personal Information
                    </Typography>
                  </Stack>

                  {[
                    { label: "Full Name",      value: fullName,  setter: setFullName,  type: "text" },
                    { label: "Email Address",  value: email,     setter: setEmail,     type: "email" },
                    { label: "Phone Number",   value: phone,     setter: setPhone,     type: "text" },
                    { label: "Job Title",      value: jobTitle,  setter: setJobTitle,  type: "text" },
                  ].map((f) => (
                    <Box key={f.label}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                        {f.label}
                      </Typography>
                      <TextField fullWidth size="small" type={f.type} value={f.value}
                        onChange={(e) => f.setter(e.target.value)} />
                    </Box>
                  ))}

                  <Box>
                    <Typography variant="caption" fontWeight={700} color="text.secondary" sx={labelSx}>
                      Role
                    </Typography>
                    <TextField select fullWidth size="small" value={role}
                      onChange={(e) => setRole(e.target.value)}>
                      {ROLE_OPTIONS.map((r) => (
                        <MenuItem key={r} value={r}>{r}</MenuItem>
                      ))}
                    </TextField>
                  </Box>

                </Stack>
              </CardContent>
            </Card>

            {/* RIGHT: Security & Preferences */}
            <Stack spacing={1.5}>

              {/* Password management */}
              <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
                <CardContent sx={{ p: { xs: 1.5, md: 2 }, "&:last-child": { pb: { xs: 1.5, md: 2 } } }}>
                  <Stack spacing={1.5}>

                    <Stack direction="row" alignItems="center" spacing={1}
                      sx={{ pb: 1.5, borderBottom: "1px solid", borderColor: "divider" }}>
                      <Icon icon="eva:lock-outline" width={18} color="#1a47b8" />
                      <Typography variant="subtitle2" fontWeight={700}
                        sx={{ textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        Security &amp; Preferences
                      </Typography>
                    </Stack>

                    {/* Password row */}
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700}>Password Management</Typography>
                        <Typography variant="caption" color="text.secondary">Last updated 3 months ago</Typography>
                      </Box>
                      <Button variant="outlined" color="primary" size="small"
                        sx={{ fontWeight: 700, fontSize: "0.78rem", minWidth: 120 }}>
                        Change Password
                      </Button>
                    </Stack>

                    <Divider />

                    {/* Notification Preferences */}
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700} mb={1}>
                        Notification Preferences
                      </Typography>
                      <Stack spacing={1}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Icon icon="eva:email-outline" width={16} color="#6b7280" />
                            <Typography variant="body2">Email Notifications</Typography>
                          </Stack>
                          <Switch checked={emailNotif} onChange={(_, v) => setEmailNotif(v)}
                            color="primary" size="small" />
                        </Stack>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Icon icon="eva:monitor-outline" width={16} color="#6b7280" />
                            <Typography variant="body2">System Alerts</Typography>
                          </Stack>
                          <Switch checked={systemAlerts} onChange={(_, v) => setSystemAlerts(v)}
                            color="primary" size="small" />
                        </Stack>
                      </Stack>
                    </Box>

                  </Stack>
                </CardContent>
              </Card>

              {/* Info banner */}
              <Card sx={{ borderRadius: 2, border: "1px solid", borderColor: "#bfdbfe", bgcolor: "#eff6ff" }}>
                <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Icon icon="eva:info-outline" width={18} color="#1d4ed8" style={{ flexShrink: 0, marginTop: 2 }} />
                    <Typography variant="body2" color="text.secondary" lineHeight={1.6}>
                      As a <strong>Senior Engineer</strong>, you have elevated permissions for catchment
                      approval and project signing. Changes to your region may affect your workflow assignments.
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>

            </Stack>
          </Box>

        </Stack>
      </Box>

      {/* ── Sticky footer bar ── */}
      <Box sx={{ borderTop: "1px solid", borderColor: "divider", px: { xs: 2, md: 3 }, py: 1.5,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        bgcolor: "background.paper", position: "sticky", bottom: 0 }}>
        <Typography variant="caption" color="text.disabled">
          © 2024 ATLAN ENGINEERING. ALL RIGHTS RESERVED.
        </Typography>
        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" color="inherit" size="small"
            onClick={() => {
              setFullName(PROFILE.fullName); setEmail(PROFILE.email);
              setPhone(PROFILE.phone); setJobTitle(PROFILE.jobTitle); setRole(PROFILE.role);
            }}>
            Cancel
          </Button>
          <Button variant="contained" color="primary" size="small"
            onClick={handleSave}
            sx={{ fontWeight: 700, px: 3 }}>
            Save Changes
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}
