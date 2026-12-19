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
    const { username, neighborhood, latitude, longitude } = req.body;
    
    const upsertedUser = await prisma.user.upsert({
      where: { firebase_uid: user.uid },
      update: {
        username: username || user.name || 'Anonymous',
        ...(neighborhood ? { neighborhood } : {}),
        ...(latitude !== undefined ? { latitude } : {}),
        ...(longitude !== undefined ? { longitude } : {}),
      },
      create: {
        firebase_uid: user.uid,
        email: user.email,
        username: username || user.name || 'Anonymous',
        neighborhood: neighborhood || 'Unknown',
        latitude: latitude || null,
        longitude: longitude || null,
      },
      include: {
        books: {
          orderBy: { added_at: 'desc' }
        }
      }
    });

    res.json(upsertedUser);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.get('/api/books', async (req, res) => {
  try {
    const { genre, neighborhood, title, author, transaction_type, condition, maxPrice, lat, lng, radius } = req.query;
    
    let ownerIds: string[] | undefined = undefined;

    if (lat && lng && radius) {
      const latFloat = parseFloat(lat as string);
      const lngFloat = parseFloat(lng as string);
      const radiusFloat = parseFloat(radius as string);
      
      const nearbyUsers: any[] = await prisma.$queryRaw`
        SELECT user_id 
        FROM "User" 
        WHERE latitude IS NOT NULL AND longitude IS NOT NULL
        AND ( 6371 * acos( cos( radians(${latFloat}) ) * cos( radians( latitude ) ) * cos( radians( longitude ) - radians(${lngFloat}) ) + sin( radians(${latFloat}) ) * sin( radians( latitude ) ) ) ) <= ${radiusFloat}
      `;
      ownerIds = nearbyUsers.map(u => u.user_id);
    }

    const books = await prisma.book.findMany({
      where: {
        status: 'AVAILABLE',
        is_approved: true,
        ...(genre ? { genre: { contains: String(genre), mode: 'insensitive' } } : {}),
        ...(title ? { title: { contains: String(title), mode: 'insensitive' } } : {}),
        ...(author ? { author: { contains: String(author), mode: 'insensitive' } } : {}),
        ...(transaction_type ? { transaction_type: String(transaction_type) as any } : {}),
        ...(condition ? { condition: String(condition) as any } : {}),
        ...(maxPrice ? { price: { lte: parseFloat(String(maxPrice)) } } : {}),
        ...(neighborhood ? { owner: { neighborhood: { contains: String(neighborhood), mode: 'insensitive' } } } : {}),
        ...(ownerIds ? { owner_id: { in: ownerIds } } : {}),
      },
      include: {
        owner: {
          select: { username: true, neighborhood: true, firebase_uid: true, latitude: true, longitude: true }
        }
      }
    });

    const userLat = lat ? parseFloat(lat as string) : null;
    const userLng = lng ? parseFloat(lng as string) : null;
    const hasCoords = userLat !== null && userLng !== null && !Number.isNaN(userLat) && !Number.isNaN(userLng);

    const serializedBooks = books.map((book) => {
      let distance_km: number | null = null;
      if (hasCoords && book.owner?.latitude != null && book.owner?.longitude != null) {
        const dLat = ((book.owner.latitude - userLat!) * Math.PI) / 180;
        const dLng = ((book.owner.longitude - userLng!) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((userLat! * Math.PI) / 180) *
            Math.cos((book.owner.latitude * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        distance_km = Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
      }
      const { latitude: _lat, longitude: _lng, ...safeOwner } = book.owner || {};
      return {
        ...book,
        owner: safeOwner,
        distance_km,
      };
    });

    res.json(serializedBooks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

const VALID_CONDITIONS = new Set(['NEW', 'GOOD', 'FAIR', 'POOR']);
const VALID_TRANSACTION_TYPES = new Set(['FREE_LEND', 'PAID_LEND', 'SELL', 'GIVE']);
const MIN_COVER_IMAGES = 1;
const MAX_COVER_IMAGES = 5;

app.post('/api/books', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const { title, author, isbn, genre, condition, transaction_type, price, cover_url, cover_urls } = req.body ?? {};

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanAuthor = typeof author === 'string' ? author.trim() : '';
    const cleanGenre = typeof genre === 'string' ? genre.trim() : '';
    const cleanIsbn = typeof isbn === 'string' && isbn.trim() ? isbn.trim() : null;
    const txType = typeof transaction_type === 'string' && transaction_type ? transaction_type : 'FREE_LEND';
    const cond = typeof condition === 'string' && condition ? condition : 'NEW';

    if (!cleanTitle) {
      return res.status(400).json({ error: 'Book title is required.' });
    }
    if (!cleanAuthor) {
      return res.status(400).json({ error: 'Author name is required.' });
    }
    if (!cleanGenre) {
      return res.status(400).json({ error: 'Genre is required.' });
    }
    if (!VALID_CONDITIONS.has(cond)) {
      return res.status(400).json({ error: 'Invalid book condition.' });
    }
    if (!VALID_TRANSACTION_TYPES.has(txType)) {
      return res.status(400).json({ error: 'Invalid sharing mode.' });
    }

    let parsedPrice: number | null = null;
    if (txType === 'PAID_LEND' || txType === 'SELL') {
      const n = Number(price);
      if (price === '' || price === null || price === undefined || !Number.isFinite(n) || n < 1) {
        return res.status(400).json({ error: 'Please enter a valid amount of at least ৳1.' });
      }
      parsedPrice = Math.round(n * 100) / 100;
    }

    let safeCoverUrls: string[] = [];
    if (Array.isArray(cover_urls)) {
      if (cover_urls.length > MAX_COVER_IMAGES) {
        return res.status(400).json({ error: `You can upload up to ${MAX_COVER_IMAGES} photos.` });
      }
      for (const u of cover_urls) {
        if (typeof u === 'string' && /^https?:\/\//i.test(u.trim())) {
          safeCoverUrls.push(u.trim());
        } else {
          return res.status(400).json({ error: 'Invalid cover image URL.' });
        }
      }
    } else if (cover_urls !== undefined && cover_urls !== null) {
      return res.status(400).json({ error: 'cover_urls must be an array of URLs.' });
    }

    if (safeCoverUrls.length === 0 && cover_url) {
      if (typeof cover_url === 'string' && /^https?:\/\//i.test(cover_url.trim())) {
        safeCoverUrls = [cover_url.trim()];
      } else {
        return res.status(400).json({ error: 'Invalid cover image URL.' });
      }
    }

    if (safeCoverUrls.length < MIN_COVER_IMAGES) {
      return res.status(400).json({ error: 'Please upload at least 1 photo of the book.' });
    }
    const safeCoverUrl = safeCoverUrls[0];

    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });

    const newBook = await prisma.book.create({
      data: {
        owner_id: dbUser.user_id,
        title: cleanTitle,
        author: cleanAuthor,
        isbn: cleanIsbn,
        genre: cleanGenre,
        condition: cond as any,
        transaction_type: txType as any,
        price: parsedPrice,
        cover_url: safeCoverUrl,
        cover_urls: safeCoverUrls,
      }
    });

    res.status(201).json(newBook);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// --- Admin Endpoints ---

// Check if user is admin
const requireAdmin = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    const user = (req as any).user;
    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser || dbUser.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

app.get('/api/admin/books/pending', authenticateUser, requireAdmin, async (_req, res) => {
  try {
    const books = await prisma.book.findMany({
      where: { is_approved: false },
      include: {
        owner: {
          select: { username: true, email: true, neighborhood: true }
        }
      },
      orderBy: { added_at: 'asc' }
    });
    res.json(books);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.patch('/api/admin/books/:id/approve', authenticateUser, requireAdmin, async (req, res) => {
  try {
    const bookId = req.params.id;
    const updatedBook = await prisma.book.update({
      where: { book_id: bookId },
      data: { is_approved: true }
    });
    res.json(updatedBook);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.delete('/api/admin/books/:id', authenticateUser, requireAdmin, async (req, res) => {
  try {
    const bookId = req.params.id;
    await prisma.book.delete({
      where: { book_id: bookId }
    });
    res.json({ message: 'Book deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});


app.get('/api/requests', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });

    const [incoming, outgoing] = await Promise.all([
      prisma.bookRequest.findMany({
        where: { book: { owner_id: dbUser.user_id } },
        include: {
          book: { select: { book_id: true, title: true, author: true, cover_url: true, transaction_type: true, price: true, status: true } },
          requester: { select: { username: true, neighborhood: true, firebase_uid: true } },
        },
        orderBy: { request_date: 'desc' },
      }),
      prisma.bookRequest.findMany({
        where: { requester_id: dbUser.user_id },
        include: {
          book: {
            select: {
              book_id: true,
              title: true,
              author: true,
              cover_url: true,
              transaction_type: true,
              price: true,
              status: true,
              owner: { select: { username: true, neighborhood: true, firebase_uid: true } },
            },
          },
        },
        orderBy: { request_date: 'desc' },
      }),
    ]);

    res.json({ incoming, outgoing });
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

    if (book.owner_id === dbUser.user_id) {
      return res.status(400).json({ error: 'Cannot request your own book' });
    }

    let requestType = 'BORROW';
    if (book.transaction_type === 'SELL') requestType = 'BUY';
    if (book.transaction_type === 'GIVE') requestType = 'CLAIM';

    const request = await prisma.$transaction(async (tx) => {
      const newReq = await tx.bookRequest.create({
        data: {
          book_id,
          requester_id: dbUser.user_id,
          type: requestType as any,
          status: 'PENDING',
        }
      });

      await tx.book.update({
        where: { book_id },
        data: { status: 'REQUESTED' }
      });

      await tx.notification.create({
        data: {
          user_id: book.owner_id,
          type: 'BOOK_REQUEST',
          title: 'New Book Request',
          message: `${dbUser.username} requested to ${requestType.toLowerCase()} "${book.title}".`,
          reference_id: newReq.request_id
        }
      });

      return newReq;
    });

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
        prisma.book.update({ where: { book_id: bookRequest.book_id }, data: { status: newBookStatus as any } }),
        prisma.notification.create({
          data: {
            user_id: bookRequest.requester_id,
            type: 'REQUEST_APPROVED',
            title: 'Request Approved',
            message: `${dbUser.username} approved your request for "${bookRequest.book.title}".`,
            reference_id: bookRequest.book_id
          }
        })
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
        prisma.book.update({ where: { book_id: bookRequest.book_id }, data: { status: 'AVAILABLE' } }),
        prisma.notification.create({
          data: {
            user_id: bookRequest.requester_id,
            type: status === 'RETURNED' ? 'RETURNED' : 'REQUEST_REJECTED',
            title: status === 'RETURNED' ? 'Book Returned' : 'Request Rejected',
            message: status === 'RETURNED' 
              ? `${dbUser.username} confirmed the return of "${bookRequest.book.title}".`
              : `${dbUser.username} rejected your request for "${bookRequest.book.title}".`,
            reference_id: bookRequest.book_id
          }
        })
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

app.get('/api/notifications', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });
    const notifications = await prisma.notification.findMany({ 
      where: { user_id: dbUser.user_id }, 
      orderBy: { created_at: 'desc' } 
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.patch('/api/notifications/:id/read', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const notificationId = req.params.id;
    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });
    
    if (notificationId === 'all') {
      await prisma.notification.updateMany({
        where: { user_id: dbUser.user_id, is_read: false },
        data: { is_read: true }
      });
      return res.json({ message: 'All notifications marked as read' });
    }

    const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
    if (!notification || notification.user_id !== dbUser.user_id) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    await prisma.notification.update({
      where: { id: notificationId },
      data: { is_read: true }
    });
    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.delete('/api/notifications/:id', authenticateUser, async (req, res) => {
  try {
    const user = (req as any).user;
    const notificationId = req.params.id;
    const dbUser = await prisma.user.findUnique({ where: { firebase_uid: user.uid } });
    if (!dbUser) return res.status(404).json({ error: 'User not found' });
    
    const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
    if (!notification || notification.user_id !== dbUser.user_id) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    await prisma.notification.delete({ where: { id: notificationId } });
    res.json({ message: 'Notification deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export const handler = serverless(app);
