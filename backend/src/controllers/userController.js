import User from '../models/User.js';
import Vendor from '../models/Vendor.js';
import { logActivity } from '../utils/activityLogger.js';

// @desc   Get all users
// @route  GET /api/users
// @access Private (Admin)
export const getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (role && role !== 'All') query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password -refreshToken')
        .populate('vendorId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      total,
      users,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    console.error('getUsers error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching users.' });
  }
};

// @desc   Get single user by ID
// @route  GET /api/users/:id
// @access Private (Admin)
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password -refreshToken')
      .populate('vendorId', 'name email');

    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    res.status(200).json({ success: true, user });
  } catch (error) {
    console.error('getUserById error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc   Update a user
// @route  PUT /api/users/:id
// @access Private (Admin)
export const updateUser = async (req, res) => {
  try {
    const { name, email, role } = req.body;

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    // Cannot change own role
    if (req.user.id === req.params.id && role && role !== user.role) {
      return res.status(400).json({ success: false, message: 'You cannot change your own role.' });
    }

    const oldRole = user.role;

    if (name) user.name = name;
    if (email) user.email = email;
    if (role) user.role = role;

    // Handle vendorId when changing to/from Vendor role
    if (role && role !== 'Vendor' && oldRole === 'Vendor') {
      user.vendorId = null;
    }

    await user.save();

    await logActivity({
      userId: req.user.id,
      action: 'Updated User',
      entityType: 'User',
      entityId: user._id,
      description: `Updated user: ${user.name} (${user.email})`,
    });

    const updatedUser = await User.findById(user._id)
      .select('-password -refreshToken')
      .populate('vendorId', 'name');

    res.status(200).json({ success: true, message: 'User updated successfully.', user: updatedUser });
  } catch (error) {
    console.error('updateUser error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A user with this email already exists.' });
    }
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};

// @desc   Delete a user
// @route  DELETE /api/users/:id
// @access Private (Admin)
export const deleteUser = async (req, res) => {
  try {
    // Cannot delete self
    if (req.user.id === req.params.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    // If Vendor role, clear the associated vendor's user reference
    if (user.role === 'Vendor' && user.vendorId) {
      await Vendor.findByIdAndUpdate(user.vendorId, { associatedUser: null });
    }

    await User.findByIdAndDelete(req.params.id);

    await logActivity({
      userId: req.user.id,
      action: 'Deleted User',
      entityType: 'User',
      entityId: user._id,
      description: `Deleted user: ${user.name} (${user.email})`,
    });

    res.status(200).json({ success: true, message: 'User deleted successfully.' });
  } catch (error) {
    console.error('deleteUser error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
