jest.mock('../models/student', () => ({ findOne: jest.fn() }));
jest.mock('../models/Faculty', () => ({ findOne: jest.fn() }));
jest.mock('../models/User', () => ({
    findOne: jest.fn(),
    findById: jest.fn(),
}));
jest.mock('../models/PasswordResetOtp', () => ({
    findOne: jest.fn(),
    deleteOne: jest.fn(),
}));
jest.mock('../utils/mailer', () => ({ sendResetOtpEmail: jest.fn() }));
jest.mock('../utils/logger', () => ({ error: jest.fn(), warn: jest.fn() }));

const Student = require('../models/student');
const Faculty = require('../models/Faculty');
const User = require('../models/User');
const PasswordResetOtp = require('../models/PasswordResetOtp');
const controller = require('./passwordResetController');

const createResponse = () => {
    const res = {};
    res.status = jest.fn(() => res);
    res.json = jest.fn(() => res);
    return res;
};

describe('admin password reset restrictions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        Student.findOne.mockResolvedValue(null);
        Faculty.findOne.mockResolvedValue(null);
        User.findOne.mockResolvedValue(null);
    });

    it('does not issue reset codes for an explicitly selected admin account', async () => {
        const req = { body: { email: 'admin@example.com', role: 'admin' } };
        const res = createResponse();

        await controller.forgotPassword(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        expect(User.findOne).not.toHaveBeenCalled();
        expect(PasswordResetOtp.findOne).not.toHaveBeenCalled();
    });

    it('does not match admin accounts when the caller omits the role', async () => {
        const req = { body: { email: 'admin@example.com' } };
        const res = createResponse();

        await controller.forgotPassword(req, res);

        expect(User.findOne).toHaveBeenCalledWith(
            expect.objectContaining({ role: { $ne: 'admin' } })
        );
        expect(res.status).toHaveBeenCalledWith(200);
    });

    it('rejects and invalidates a reset code already issued to an admin', async () => {
        const row = {
            _id: 'otp-row-id',
            userId: 'admin-user-id',
            userModel: 'User',
            attempts: 0,
            expiresAt: new Date(Date.now() + 60_000),
        };
        const admin = { role: 'admin', save: jest.fn() };
        PasswordResetOtp.findOne.mockResolvedValue(row);
        PasswordResetOtp.deleteOne.mockResolvedValue({ deletedCount: 1 });
        User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(admin) });
        const req = { body: { otp: '123456', newPassword: 'new-password' } };
        const res = createResponse();

        await controller.resetPassword(req, res);

        expect(PasswordResetOtp.deleteOne).toHaveBeenCalledWith({ _id: row._id });
        expect(admin.save).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ code: 'OTP_INVALID' })
        );
    });
});
