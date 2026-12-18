const express = require('express');
const Teacher = require('../models/Teacher');
const User = require('../models/User');
const { logAudit } = require('../middleware/auditLog');
const { MIN_ACCOUNT_PASSWORD_LENGTH, isAcceptableAccountPassword } = require('../utils/passwordPolicy');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

router.patch('/:id/academic-assignment', protect, authorize('director-of-studies'), async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) return res.status(404).json({ error: { message: 'Teacher profile not found' } });
    const { subjects, classes, departments } = req.body;
    if (subjects !== undefined && !Array.isArray(subjects)) return res.status(400).json({ error: { message: 'subjects must be an array' } });
    if (classes !== undefined && !Array.isArray(classes)) return res.status(400).json({ error: { message: 'classes must be an array' } });
    if (departments !== undefined && !Array.isArray(departments)) return res.status(400).json({ error: { message: 'departments must be an array' } });
    const oldValue = { subjects: teacher.subjects, classes: teacher.classes, departments: teacher.departments };
    if (subjects !== undefined) teacher.subjects = subjects;
    if (classes !== undefined) teacher.classes = classes;
    if (departments !== undefined) teacher.departments = departments;
    await teacher.save();
    await logAudit(req, { action: 'teacher.academic-assignment-updated', module: 'teachers', recordId: teacher._id,
      oldValue, newValue: { subjects: teacher.subjects, classes: teacher.classes, departments: teacher.departments } });
    const updated = await Teacher.findById(teacher._id).populate('user', '-password').populate('subjects').populate('classes');
    res.json(updated);
  } catch (err) { res.status(400).json({ error: { message: err.message } }); }
});

// @route   POST /api/teachers
// @desc    Add a teacher profile (Creates User account + Teacher profile)
// @access  Private (Admin/Super-Admin/Headteacher/DOS)
router.post('/', protect, authorize('admin', 'super-admin'), async (req, res) => {
  const { name, email, password, qualification, phoneNumber, subjects, classes, departments, role = 'teacher' } = req.body;
  if (!['teacher', 'class-teacher', 'hod'].includes(role)) {
    return res.status(400).json({ error: { message: 'Teacher accounts may only use teacher, class-teacher, or hod roles' } });
  }
  if (!isAcceptableAccountPassword(password)) {
    return res.status(400).json({ error: { message: `Set an account password of at least ${MIN_ACCOUNT_PASSWORD_LENGTH} characters` } });
  }

  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ error: { message: 'User with this email already exists' } });
    }

    const user = await User.create({
      name,
      email,
      password,
      role
    });

    const teacher = await Teacher.create({
      user: user._id,
      qualification,
      phoneNumber,
      subjects: subjects || [],
      classes: classes || [],
      departments: departments || []
    });

    const populatedTeacher = await Teacher.findById(teacher._id)
      .populate('user', '-password')
      .populate('subjects')
      .populate('classes');

    res.status(201).json(populatedTeacher);
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
});

// @route   GET /api/teachers
// @desc    Get all teachers
// @access  Private
router.get('/', protect, authorize('admin', 'super-admin', 'headteacher', 'director-of-studies', 'supervisor', 'deputy-head', 'academic-admin', 'teacher', 'registrar'), async (req, res) => {
  try {
    const teachers = await Teacher.find({})
      .populate('user', '-password')
      .populate('subjects')
      .populate('classes');
    res.status(200).json(teachers);
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
});

// @route   GET /api/teachers/:id
// @desc    Get teacher profile details
// @access  Private
router.get('/:id', protect, authorize('admin', 'super-admin', 'supervisor', 'deputy-head', 'academic-admin'), async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('user', '-password')
      .populate('subjects')
      .populate('classes');
    if (!teacher) {
      return res.status(404).json({ error: { message: 'Teacher profile not found' } });
    }
    res.status(200).json(teacher);
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
});

// @route   PUT /api/teachers/:id
// @desc    Update teacher profile
// @access  Private (Admin/Super-Admin)
router.put('/:id', protect, authorize('admin', 'super-admin'), async (req, res) => {
  const { name, email, qualification, phoneNumber, subjects, classes, departments } = req.body;

  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ error: { message: 'Teacher profile not found' } });
    }

    if (name) {
      await User.findByIdAndUpdate(teacher.user, { name });
    }

    if (email) {
      await User.findByIdAndUpdate(teacher.user, { email });
    }

    teacher.qualification = qualification || teacher.qualification;
    teacher.phoneNumber = phoneNumber || teacher.phoneNumber;

    if (Array.isArray(subjects)) teacher.subjects = subjects;
    if (Array.isArray(classes)) teacher.classes = classes;
    if (Array.isArray(departments)) teacher.departments = departments;

    await teacher.save();

    const updatedTeacher = await Teacher.findById(teacher._id)
      .populate('user', '-password')
      .populate('subjects')
      .populate('classes');

    res.status(200).json(updatedTeacher);
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
});

// @route   DELETE /api/teachers/:id
// @desc    Delete teacher profile and user account
// @access  Private (Admin/Super-Admin)
router.delete('/:id', protect, authorize('admin', 'super-admin'), async (req, res) => {
  try {
    const teacher = await Teacher.findById(req.params.id);
    if (!teacher) {
      return res.status(404).json({ error: { message: 'Teacher profile not found' } });
    }

    // Remove User account
    await User.findByIdAndDelete(teacher.user);
    // Remove Teacher profile
    await teacher.deleteOne();

    res.status(200).json({ message: 'Teacher profile and account deleted' });
  } catch (error) {
    res.status(500).json({ error: { message: error.message } });
  }
});

module.exports = router;
