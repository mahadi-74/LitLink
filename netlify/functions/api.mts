import serverless from 'serverless-http';
import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import admin from 'firebase-admin';

// Initialize Firebase Admin (lazy load config based on environment)
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
    });
  } catch (error) {
    console.error('Firebase Admin initialization error', error);
  }
}

const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json());

// Auth Middleware
const authenticateUser = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    (req as any).user = decodedToken;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/users/sync', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const { username, neighborhood } = req.body;
    
    const upsertedUser = await prisma.user.upsert({
      where: { firebase_uid: user.uid },
      update: {
        username: username || user.name || 'Anonymous',
        neighborhood: neighborhood || 'Unknown',
      },
      create: {
        firebase_uid: user.uid,
        email: user.email,
        username: username || user.name || 'Anonymous',
        neighborhood: neighborhood || 'Unknown',
      },
    });

    res.json(upsertedUser);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/books', async (req, res) => {
  try {
    const { genre, neighborhood } = req.query;
    
    const books = await prisma.book.findMany({
      where: {
        ...(genre ? { genre: String(genre) } : {}),
        status: 'AVAILABLE',
        ...(neighborhood ? {
          owner: {
            neighborhood: String(neighborhood)
          }
        } : {})
      },
      include: {
        owner: {
          select: { username: true, neighborhood: true }
        }
      }
    });

    res.json(books);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/books', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const { title, author, isbn, genre, condition, transaction_type, price } = req.body;

    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });

    const newBook = await prisma.book.create({
      data: {
        owner_id: dbUser.user_id,
        title,
        author,
        isbn,
        genre,
        condition,
        transaction_type: transaction_type || 'FREE_LEND',
        price: price ? parseFloat(price) : null,
      }
    });

    res.status(201).json(newBook);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/requests', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const { book_id } = req.body;

    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });

    const book = await prisma.book.findUnique({ where: { book_id } });
    if (!book || book.status !== 'AVAILABLE') {
      return res.status(400).json({ error: 'Book is not available' });
    }

    let requestType = 'BORROW';
    if (book.transaction_type === 'SELL') requestType = 'BUY';
    if (book.transaction_type === 'GIVE') requestType = 'CLAIM';

    const [request] = await prisma.$transaction([
      prisma.bookRequest.create({
        data: {
          book_id,
          requester_id: dbUser.user_id,
          type: requestType as any,
          status: 'PENDING',
        }
      }),
      prisma.book.update({
        where: { book_id },
        data: { status: 'REQUESTED' }
      })
    ]);

    res.status(201).json(request);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.patch('/api/requests/:id/status', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const request_id = req.params.id;
    const { status } = req.body; // APPROVED, REJECTED, RETURNED

    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });

    const bookRequest = await prisma.bookRequest.findUnique({
      where: { request_id },
      include: { book: true }
    });

    if (!bookRequest) return res.status(404).json({ error: 'Request not found' });
    
    // Only owner can approve/reject/confirm return
    if (bookRequest.book.owner_id !== dbUser.user_id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (status === 'APPROVED') {
      let newBookStatus = 'BORROWED';
      if (bookRequest.type === 'BUY') newBookStatus = 'SOLD';
      if (bookRequest.type === 'CLAIM') newBookStatus = 'GIVEN';

      await prisma.$transaction([
        prisma.bookRequest.update({ where: { request_id }, data: { status } }),
        prisma.book.update({ where: { book_id: bookRequest.book_id }, data: { status: newBookStatus as any } })
      ]);
    } else if (status === 'RETURNED' || status === 'REJECTED') {
      await prisma.$transaction([
        prisma.bookRequest.update({ 
          where: { request_id }, 
          data: { 
            status,
            ...(status === 'RETURNED' ? { return_date: new Date() } : {})
          } 
        }),
        prisma.book.update({ where: { book_id: bookRequest.book_id }, data: { status: 'AVAILABLE' } })
      ]);
    } else {
      return res.status(400).json({ error: 'Invalid status' });
    }

    res.json({ message: `Request ${status}` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/goals', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });
    const goals = await prisma.readingGoal.findMany({ where: { user_id: dbUser.user_id }, orderBy: { created_at: 'desc' } });
    res.json(goals);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.post('/api/goals', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const { target_books, end_date } = req.body;
    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });
    
    const goal = await prisma.readingGoal.create({
      data: {
        user_id: dbUser.user_id,
        target_books: parseInt(target_books, 10),
        end_date: new Date(end_date),
      }
    });
    res.status(201).json(goal);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export const handler = serverless(app);
