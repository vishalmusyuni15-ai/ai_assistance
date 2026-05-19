const FaceHistory = require('../models/FaceHistory');

exports.saveDetection = async (req, res) => {
    try {
        const {
            name,
            age,
            gender,
            emotion,
            confidence,
            smile,
            eyeContact,
            direction,
            rawData
        } = req.body;

        const history = await FaceHistory.create({
            userId: req.user._id,
            name: name || req.user.name || 'User',
            age,
            gender,
            emotion,
            confidence,
            smile,
            eyeContact,
            direction,
            rawData: rawData || {}
        });

        res.json(history);
    } catch (error) {
        console.error('Save Detection Error:', error);
        res.status(500).json({ message: 'Unable to save detection history.' });
    }
};

exports.getVisionHistory = async (req, res) => {
    try {
        const history = await FaceHistory.find({ userId: req.user._id })
            .sort({ timestamp: -1 })
            .limit(50);

        res.json(history);
    } catch (error) {
        console.error('Vision History Error:', error);
        res.status(500).json({ message: 'Unable to load vision history.' });
    }
};
