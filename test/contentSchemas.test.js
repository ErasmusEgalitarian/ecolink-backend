const validate = require('../middlewares/validate');
const { createContentSchema } = require('../schemas/contentSchemas');

const mockRequest = (body = {}) => ({ body });
const mockResponse = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
};
const mockNext = jest.fn();

describe('Content Schema Validation', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('validates a minimal article payload', () => {
        const req = mockRequest({
            slug: 'como-doar',
            category: 'getting_started',
            translations: {
                pt: {
                    title: 'Como doar',
                    excerpt: 'Passo a passo',
                },
                en: {
                    title: 'How to donate',
                },
            },
            blocks: [
                {
                    type: 'paragraph',
                    content: {
                        pt: 'Texto em português',
                        en: 'English text',
                    },
                },
            ],
        });
        const res = mockResponse();
        const middleware = validate(createContentSchema);

        middleware(req, res, mockNext);

        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(req.body.slug).toBe('como-doar');
    });

    it('rejects image block without mediaId', () => {
        const req = mockRequest({
            slug: 'imagem-sem-media',
            category: 'material_types',
            translations: {
                pt: { title: 'Imagem' },
            },
            blocks: [
                {
                    type: 'image',
                    content: { pt: 'Legenda' },
                },
            ],
        });
        const res = mockResponse();
        const middleware = validate(createContentSchema);

        middleware(req, res, mockNext);

        expect(mockNext).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(400);
    });

    it('accepts a YouTube video URL typed without https:// and normalizes it', () => {
        const req = mockRequest({
            slug: 'video-sem-https',
            category: 'getting_started',
            translations: { pt: { title: 'Vídeo' } },
            blocks: [
                {
                    type: 'video',
                    video: {
                        provider: 'youtube',
                        url: 'www.youtube.com/watch?v=dQw4w9WgXcQ',
                    },
                },
            ],
        });
        const res = mockResponse();

        validate(createContentSchema)(req, res, mockNext);

        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
        expect(req.body.blocks[0].video.url).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    });

    it('keeps URLs that already include a protocol untouched', () => {
        const req = mockRequest({
            slug: 'video-com-https',
            category: 'getting_started',
            translations: { pt: { title: 'Vídeo' } },
            blocks: [
                {
                    type: 'video',
                    video: { provider: 'youtube', url: 'https://youtu.be/dQw4w9WgXcQ' },
                },
            ],
        });
        const res = mockResponse();

        validate(createContentSchema)(req, res, mockNext);

        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(req.body.blocks[0].video.url).toBe('https://youtu.be/dQw4w9WgXcQ');
    });
});
