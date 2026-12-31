describe('sendResetOtpEmail', () => {
    const smtpKeys = ['SMTP_USER', 'SMTP_PASS', 'EMAIL_USER', 'EMAIL_PASS'];
    let originalEnv;

    beforeEach(() => {
        originalEnv = Object.fromEntries(smtpKeys.map((key) => [key, process.env[key]]));
        smtpKeys.forEach((key) => delete process.env[key]);
    });

    afterEach(() => {
        smtpKeys.forEach((key) => {
            if (originalEnv[key] === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = originalEnv[key];
            }
        });
    });

    it('reports missing SMTP credentials before attempting delivery', async () => {
        let mailer;
        jest.isolateModules(() => {
            mailer = require('./mailer');
        });

        await expect(mailer.sendResetOtpEmail('user@example.com', '123456', 'https://example.com/reset'))
            .rejects.toMatchObject({ code: 'SMTP_CONFIG_MISSING' });
    });
});
