import express from 'express';
import cors from 'cors';
import { Octokit } from '@octokit/rest';
import 'dotenv/config';

const app = express();
app.use(cors());
app.use(express.json());

// GitHub kimlik bilgileri Railway Variables'tan çekilecek
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });
const GIST_ID = process.env.GIST_ID;

async function getFile(filename) {
    const { data } = await octokit.gists.get({ gist_id: GIST_ID });
    return JSON.parse(data.files[filename]?.content || '[]');
}

async function updateFile(filename, content) {
    await octokit.gists.update({
        gist_id: GIST_ID,
        files: { [filename]: { content: JSON.stringify(content, null, 2) } }
    });
}

// API YOLLARI
app.post('/api/auth/register', async (req, res) => {
    try {
        const users = await getFile('users.json');
        if (users.find(u => u.username === req.body.username)) {
            return res.status(400).json({ error: 'Bu kullanıcı adı zaten alınmış!' });
        }
        users.push(req.body);
        await updateFile('users.json', users);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: 'Kayıt hatası' }); }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const users = await getFile('users.json');
        const user = users.find(u => u.username === req.body.username && u.password === req.body.password);
        if (user) res.json({ success: true, user: { username: user.username } });
        else res.status(401).json({ error: 'Hatalı kullanıcı adı veya şifre!' });
    } catch (e) { res.status(500).json({ error: 'Giriş hatası' }); }
});

app.get('/api/posts', async (req, res) => {
    try { res.json(await getFile('posts.json')); }
    catch (e) { res.status(500).json({ error: 'Veri çekme hatası' }); }
});

app.post('/api/posts', async (req, res) => {
    try {
        const posts = await getFile('posts.json');
        posts.push(req.body);
        await updateFile('posts.json', posts);
        res.json({ success: true });
    } catch (e) { res.status(500).json({ error: 'Paylaşım hatası' }); }
});

// Railway port ayarı (Railway'in verdiği portu kullan, yoksa 5000)
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 AnadoluOS Sunucusu ${PORT} portunda aktif!`));
