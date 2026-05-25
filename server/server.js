const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const port = 5000;

// middleware - allows us to read JSON from requests
app.use(express.json());
app.use(cors());

// ─── CONNECT TO MONGODB ───────────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected!'))
  .catch((err) => console.log('MongoDB error:', err));

// ─── SCHEMAS & MODELS ─────────────────────────────────────────────────────────
// This defines the shape of our data in MongoDB

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
}, { timestamps: true });

const incomeSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title:       { type: String, required: true },
  amount:      { type: Number, required: true },
  category:    { type: String, required: true },
  date:        { type: Date,   required: true },
  description: { type: String, default: '' },
}, { timestamps: true });

const expenseSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title:       { type: String, required: true },
  amount:      { type: Number, required: true },
  category:    { type: String, required: true },
  date:        { type: Date,   required: true },
  description: { type: String, default: '' },
}, { timestamps: true });

// Models are what we use to talk to MongoDB
const User    = mongoose.model('User',    userSchema);
const Income  = mongoose.model('Income',  incomeSchema);
const Expense = mongoose.model('Expense', expenseSchema);

// ─── MIDDLEWARE: CHECK JWT TOKEN ──────────────────────────────────────────────
// This runs before any protected route to make sure the user is logged in
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ message: 'No token, access denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id; // attach user id to the request
    next(); // move on to the actual route
  } catch (err) {
    return res.status(401).json({ message: 'Token is invalid' });
  }
};

// ─── TEST ROUTE ───────────────────────────────────────────────────────────────
app.get('/test', (req, res) => {
  res.send('Finance Tracker API is working!');
});

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────

// REGISTER - create a new user
app.post('/auth/register', async (req, res) => {
  const { name, email, password } = req.body;

  try {
    // check if user already exists
    const existingUser = await User.findOne({ email: email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // hash the password before saving (never save plain passwords!)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // save new user to database
    const newUser = new User({
      name: name,
      email: email,
      password: hashedPassword,
    });
    await newUser.save();

    // create a JWT token for the user
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: '30d' });

    res.status(201).json({
      status: true,
      message: 'User registered successfully',
      token: token,
      user: { id: newUser._id, name: newUser.name, email: newUser.email },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// LOGIN - check credentials and return token
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // find user in database
    const user = await User.findOne({ email: email });
    if (!user) {
      return res.status(401).json({ status: false, message: 'User not found' });
    }

    // compare the password with the hashed one in database
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ status: false, message: 'Wrong password' });
    }

    // create JWT token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });

    res.status(200).json({
      status: true,
      message: 'Login successful',
      token: token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── INCOME ROUTES ────────────────────────────────────────────────────────────

// GET all income for the logged in user
app.get('/income', verifyToken, async (req, res) => {
  try {
    const incomes = await Income.find({ userId: req.userId }).sort({ date: -1 });
    res.status(200).json(incomes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADD new income
app.post('/income', verifyToken, async (req, res) => {
  const { title, amount, category, date, description } = req.body;

  try {
    const newIncome = new Income({
      userId: req.userId,
      title: title,
      amount: amount,
      category: category,
      date: date,
      description: description,
    });
    await newIncome.save();
    res.status(201).json({ status: true, message: 'Income added', income: newIncome });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE income
app.put('/income/:id', verifyToken, async (req, res) => {
  try {
    const updated = await Income.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({ status: true, message: 'Income updated', income: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE income
app.delete('/income/:id', verifyToken, async (req, res) => {
  try {
    await Income.findByIdAndDelete(req.params.id);
    res.status(200).json({ status: true, message: 'Income deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── EXPENSE ROUTES ───────────────────────────────────────────────────────────

// GET all expenses for the logged in user
app.get('/expense', verifyToken, async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.userId }).sort({ date: -1 });
    res.status(200).json(expenses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADD new expense
app.post('/expense', verifyToken, async (req, res) => {
  const { title, amount, category, date, description } = req.body;

  try {
    const newExpense = new Expense({
      userId: req.userId,
      title: title,
      amount: amount,
      category: category,
      date: date,
      description: description,
    });
    await newExpense.save();
    res.status(201).json({ status: true, message: 'Expense added', expense: newExpense });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE expense
app.put('/expense/:id', verifyToken, async (req, res) => {
  try {
    const updated = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json({ status: true, message: 'Expense updated', expense: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE expense
app.delete('/expense/:id', verifyToken, async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.status(200).json({ status: true, message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── START SERVER ─────────────────────────────────────────────────────────────
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
