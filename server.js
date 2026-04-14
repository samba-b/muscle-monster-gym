const express = require("express");
const path = require("path");
const fs = require("fs/promises");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data", "members.json");

const ADMINS = [
  {
    user: "admin",
    pass: "admin123",
    name: "Admin User",
    role: "Administrator",
  },
  {
    user: "manager",
    pass: "manager456",
    name: "Branch Manager",
    role: "Manager",
  },
];

app.use(express.json());
app.use(require("cors")());
app.use(express.static(path.join(__dirname)));

async function readMembers() {
  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(content || "[]");
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

async function writeMembers(members) {
  await fs.writeFile(DATA_FILE, JSON.stringify(members, null, 2), "utf8");
}

function getNextMemberNumber(members) {
  return (
    members.reduce((max, member) => {
      const num = parseInt((member.id || "").replace(/^MM-/, ""), 10);
      return Number.isFinite(num) ? Math.max(max, num) : max;
    }, 1000) + 1
  );
}

app.post("/api/login", (req, res) => {
  const { user, pass } = req.body || {};
  const admin = ADMINS.find((a) => a.user === user && a.pass === pass);
  if (!admin) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  return res.json({ admin });
});

app.get("/api/members", async (req, res) => {
  const members = await readMembers();
  res.json(members);
});

app.post("/api/members", async (req, res) => {
  const members = await readMembers();
  const payload = req.body || {};
  if (!payload.name || !payload.phone) {
    return res.status(400).json({ error: "Name and phone are required" });
  }
  if (members.some((m) => m.phone === payload.phone)) {
    return res.status(400).json({ error: "Phone number already exists" });
  }
  const number = getNextMemberNumber(members);
  const member = {
    ...payload,
    id: `MM-${number}`,
    membershipId: payload.membershipId || `MM-${number}`,
    addedBy: payload.addedBy || "System",
    addedAt: payload.addedAt || new Date().toISOString(),
  };
  members.push(member);
  await writeMembers(members);
  res.json(member);
});

app.put("/api/members/:id", async (req, res) => {
  const members = await readMembers();
  const { id } = req.params;
  const index = members.findIndex((m) => m.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Member not found" });
  }
  members[index] = {
    ...members[index],
    ...req.body,
    id,
    membershipId: req.body.membershipId || members[index].membershipId,
  };
  await writeMembers(members);
  res.json(members[index]);
});

app.delete("/api/members/:id", async (req, res) => {
  const members = await readMembers();
  const { id } = req.params;
  const filtered = members.filter((m) => m.id !== id);
  if (filtered.length === members.length) {
    return res.status(404).json({ error: "Member not found" });
  }
  await writeMembers(filtered);
  res.json({ success: true });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "muscle-monster-gym.html"));
});

app.listen(PORT, () => {
  console.log(`Muscle Monster Gym app listening at http://localhost:${PORT}`);
});
