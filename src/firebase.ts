import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  orderBy
} from 'firebase/firestore';
import { Product, Order } from './types';

// Web Firebase config can be passed via env variables if present
const firebaseConfig = {
  apiKey: (import.meta as any).env.VITE_FIREBASE_API_KEY || "",
  authDomain: (import.meta as any).env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: (import.meta as any).env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: (import.meta as any).env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: (import.meta as any).env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: (import.meta as any).env.VITE_FIREBASE_APP_ID || ""
};

// Check if we should use actual firebase or simulated local firebase (fallback)
const isFirebaseConfigured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

let app;
let auth: any = null;
let db: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    console.error("Firebase initialization failed, falling back to local simulation:", error);
  }
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: 'customer' | 'admin';
  addresses: Address[];
  wishlist: string[]; // Product IDs
}

export interface Address {
  id: string;
  name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  isDefault: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  minPurchase: number;
  active: boolean;
}

// Seed Initial Coupons
const DEFAULT_COUPONS: Coupon[] = [
  { code: 'MINI10', discountType: 'percentage', value: 10, minPurchase: 500, active: true },
  { code: 'WELCOME200', discountType: 'fixed', value: 200, minPurchase: 1999, active: true },
  { code: 'FESTIVE15', discountType: 'percentage', value: 15, minPurchase: 1000, active: true },
  { code: 'FREESHIP', discountType: 'fixed', value: 100, minPurchase: 1499, active: true }
];

// Seed Initial Reviews
const DEFAULT_REVIEWS: Review[] = [
  { id: 'rev_1', productId: 'prod_1', userName: 'Ananya Sharma', rating: 5, comment: 'Absolutely breathtaking! The Banarasi golden zari work is exquisite and heavy, perfect for bridal wear.', date: '2026-06-15' },
  { id: 'rev_2', productId: 'prod_1', userName: 'Pooja Patel', rating: 4, comment: 'Beautiful fabric and elegant fall. Highly recommended.', date: '2026-06-20' },
  { id: 'rev_3', productId: 'prod_2', userName: 'Rahul Verma', rating: 5, comment: 'The tilla embroidery is incredibly clean. Perfect fit and royal feel.', date: '2026-07-02' }
];

// --- SIMULATED STORAGE SERVICES ---
// These are used when real Firebase config is not fully established, ensuring a functional app at all times.

const getLocalData = (key: string, defaultValue: any) => {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  }
  try {
    return JSON.parse(data);
  } catch {
    return defaultValue;
  }
};

const setLocalData = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Initialize simulated database tables in local storage if not already there
getLocalData('mc_coupons', DEFAULT_COUPONS);
getLocalData('mc_reviews', DEFAULT_REVIEWS);
getLocalData('mc_users', []);

// Active User state helper
let activeUser: UserProfile | null = null;
const userListeners: ((user: UserProfile | null) => void)[] = [];

const triggerUserListeners = () => {
  userListeners.forEach(listener => listener(activeUser));
};

export const getStoredUsers = (): UserProfile[] => {
  return getLocalData('mc_users', []);
};

export const saveStoredUsers = (users: UserProfile[]) => {
  setLocalData('mc_users', users);
};

// --- AUTHENTICATION API ---
export const authService = {
  subscribe: (callback: (user: UserProfile | null) => void) => {
    userListeners.push(callback);
    // Trigger initially
    callback(activeUser);
    
    // Listen to real Firebase if configured
    if (isFirebaseConfigured && auth) {
      return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
        if (firebaseUser) {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            activeUser = userDoc.data() as UserProfile;
          } else {
            // Create profile
            const profile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || "",
              displayName: firebaseUser.email?.split('@')[0] || "User",
              role: firebaseUser.email?.includes('admin') || firebaseUser.email?.includes('seller') ? 'admin' : 'customer',
              addresses: [],
              wishlist: []
            };
            await setDoc(doc(db, 'users', firebaseUser.uid), profile);
            activeUser = profile;
          }
        } else {
          activeUser = null;
        }
        triggerUserListeners();
      });
    }

    // Return unsubscriber for simulation
    return () => {
      const idx = userListeners.indexOf(callback);
      if (idx > -1) userListeners.splice(idx, 1);
    };
  },

  signup: async (email: string, password: string, displayName: string): Promise<UserProfile> => {
    if (isFirebaseConfigured && auth) {
      try {
        const credentials = await createUserWithEmailAndPassword(auth, email, password);
        const profile: UserProfile = {
          uid: credentials.user.uid,
          email,
          displayName,
          role: email.toLowerCase().includes('admin') || email.toLowerCase().includes('seller') ? 'admin' : 'customer',
          addresses: [],
          wishlist: []
        };
        await setDoc(doc(db, 'users', credentials.user.uid), profile);
        activeUser = profile;
        triggerUserListeners();
        return profile;
      } catch (error: any) {
        throw new Error(error.message);
      }
    } else {
      // Local Simulation Signup
      const users = getStoredUsers();
      if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error("Email already registered!");
      }
      const profile: UserProfile = {
        uid: 'user_' + Date.now(),
        email,
        displayName,
        role: email.toLowerCase().includes('admin') || email.toLowerCase().includes('seller') ? 'admin' : 'customer',
        addresses: [],
        wishlist: []
      };
      users.push(profile);
      saveStoredUsers(users);
      activeUser = profile;
      triggerUserListeners();
      return profile;
    }
  },

  login: async (email: string, password: string): Promise<UserProfile> => {
    if (isFirebaseConfigured && auth) {
      try {
        const credentials = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db, 'users', credentials.user.uid));
        if (userDoc.exists()) {
          activeUser = userDoc.data() as UserProfile;
        } else {
          activeUser = {
            uid: credentials.user.uid,
            email,
            displayName: email.split('@')[0],
            role: email.toLowerCase().includes('admin') || email.toLowerCase().includes('seller') ? 'admin' : 'customer',
            addresses: [],
            wishlist: []
          };
          await setDoc(doc(db, 'users', credentials.user.uid), activeUser);
        }
        triggerUserListeners();
        return activeUser;
      } catch (error: any) {
        throw new Error(error.message);
      }
    } else {
      // Local Simulation Login
      const users = getStoredUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!user) {
        throw new Error("Invalid email or password!");
      }
      // Simplistic credentials check (any pass works for simulation)
      activeUser = user;
      triggerUserListeners();
      return user;
    }
  },

  logout: async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    activeUser = null;
    triggerUserListeners();
  },

  updateProfile: async (updatedProfile: UserProfile): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'users', updatedProfile.uid), updatedProfile);
    } else {
      const users = getStoredUsers();
      const idx = users.findIndex(u => u.uid === updatedProfile.uid);
      if (idx > -1) {
        users[idx] = updatedProfile;
        saveStoredUsers(users);
      }
    }
    activeUser = updatedProfile;
    triggerUserListeners();
  }
};

// --- PRODUCT DATABASE API ---
export const productService = {
  loadProducts: async (): Promise<Product[]> => {
    if (isFirebaseConfigured && db) {
      try {
        const querySnapshot = await getDocs(collection(db, 'products'));
        const firebaseProds: Product[] = [];
        querySnapshot.forEach((doc) => {
          firebaseProds.push({ id: doc.id, ...doc.data() } as Product);
        });
        if (firebaseProds.length > 0) return firebaseProds;
      } catch (err) {
        console.error("Firestore read error:", err);
      }
    }
    return getLocalData('libas_boutique_products', []);
  },

  addProduct: async (product: Product): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'products', product.id), product);
    }
    const current = getLocalData('libas_boutique_products', []);
    setLocalData('libas_boutique_products', [product, ...current]);
  },

  updateProduct: async (product: Product): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'products', product.id), product);
    }
    const current: Product[] = getLocalData('libas_boutique_products', []);
    const idx = current.findIndex(p => p.id === product.id);
    if (idx > -1) {
      current[idx] = product;
      setLocalData('libas_boutique_products', current);
    }
  },

  deleteProduct: async (productId: string): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'products', productId));
    }
    const current: Product[] = getLocalData('libas_boutique_products', []);
    setLocalData('libas_boutique_products', current.filter(p => p.id !== productId));
  }
};

// --- WISHLIST SERVICE ---
export const wishlistService = {
  toggleWishlist: async (userId: string, productId: string): Promise<string[]> => {
    const users = getStoredUsers();
    const userIdx = users.findIndex(u => u.uid === userId);
    let updatedWishlist: string[] = [];

    if (userIdx > -1) {
      const user = users[userIdx];
      const wishlist = user.wishlist || [];
      if (wishlist.includes(productId)) {
        updatedWishlist = wishlist.filter(id => id !== productId);
      } else {
        updatedWishlist = [...wishlist, productId];
      }
      user.wishlist = updatedWishlist;
      users[userIdx] = user;
      saveStoredUsers(users);
      
      if (activeUser && activeUser.uid === userId) {
        activeUser.wishlist = updatedWishlist;
        triggerUserListeners();
      }

      if (isFirebaseConfigured && db) {
        await updateDoc(doc(db, 'users', userId), { wishlist: updatedWishlist });
      }
    }
    return updatedWishlist;
  }
};

// --- ADDRESS SERVICE ---
export const addressService = {
  saveAddress: async (userId: string, address: Address): Promise<Address[]> => {
    const users = getStoredUsers();
    const userIdx = users.findIndex(u => u.uid === userId);
    let updatedAddresses: Address[] = [];

    if (userIdx > -1) {
      const user = users[userIdx];
      let addresses = user.addresses || [];
      
      // If setting as default, unset others first
      if (address.isDefault) {
        addresses = addresses.map(addr => ({ ...addr, isDefault: false }));
      }

      const existingIdx = addresses.findIndex(a => a.id === address.id);
      if (existingIdx > -1) {
        addresses[existingIdx] = address;
      } else {
        addresses.push(address);
      }

      // If it is the first address, default it
      if (addresses.length === 1) {
        addresses[0].isDefault = true;
      }

      user.addresses = addresses;
      users[userIdx] = user;
      saveStoredUsers(users);

      if (activeUser && activeUser.uid === userId) {
        activeUser.addresses = addresses;
        triggerUserListeners();
      }

      if (isFirebaseConfigured && db) {
        await updateDoc(doc(db, 'users', userId), { addresses });
      }
      updatedAddresses = addresses;
    }
    return updatedAddresses;
  },

  deleteAddress: async (userId: string, addressId: string): Promise<Address[]> => {
    const users = getStoredUsers();
    const userIdx = users.findIndex(u => u.uid === userId);
    let updatedAddresses: Address[] = [];

    if (userIdx > -1) {
      const user = users[userIdx];
      let addresses = user.addresses || [];
      const wasDefault = addresses.find(a => a.id === addressId)?.isDefault;
      
      addresses = addresses.filter(a => a.id !== addressId);
      
      if (wasDefault && addresses.length > 0) {
        addresses[0].isDefault = true;
      }

      user.addresses = addresses;
      users[userIdx] = user;
      saveStoredUsers(users);

      if (activeUser && activeUser.uid === userId) {
        activeUser.addresses = addresses;
        triggerUserListeners();
      }

      if (isFirebaseConfigured && db) {
        await updateDoc(doc(db, 'users', userId), { addresses });
      }
      updatedAddresses = addresses;
    }
    return updatedAddresses;
  }
};

// --- REVIEWS & RATINGS SERVICE ---
export const reviewService = {
  loadReviews: async (productId: string): Promise<Review[]> => {
    if (isFirebaseConfigured && db) {
      try {
        const q = query(collection(db, 'reviews'), where('productId', '==', productId));
        const querySnapshot = await getDocs(q);
        const fbReviews: Review[] = [];
        querySnapshot.forEach((doc) => {
          fbReviews.push({ id: doc.id, ...doc.data() } as Review);
        });
        if (fbReviews.length > 0) return fbReviews;
      } catch (err) {
        console.error("Reviews load error:", err);
      }
    }
    const allReviews: Review[] = getLocalData('mc_reviews', DEFAULT_REVIEWS);
    return allReviews.filter(r => r.productId === productId);
  },

  addReview: async (review: Review): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'reviews'), review);
    }
    const allReviews = getLocalData('mc_reviews', DEFAULT_REVIEWS);
    allReviews.unshift(review);
    setLocalData('mc_reviews', allReviews);

    // Update Product review counters & ratings
    const products: Product[] = getLocalData('libas_boutique_products', []);
    const pIdx = products.findIndex(p => p.id === review.productId);
    if (pIdx > -1) {
      const currentProduct = products[pIdx];
      const prodReviews = allReviews.filter(r => r.productId === review.productId);
      const totalRating = prodReviews.reduce((sum, r) => sum + r.rating, 0);
      currentProduct.reviewsCount = prodReviews.length;
      currentProduct.rating = Number((totalRating / prodReviews.length).toFixed(1));
      
      products[pIdx] = currentProduct;
      setLocalData('libas_boutique_products', products);

      if (isFirebaseConfigured && db) {
        await updateDoc(doc(db, 'products', review.productId), {
          reviewsCount: currentProduct.reviewsCount,
          rating: currentProduct.rating
        });
      }
    }
  }
};

// --- COUPON SERVICE ---
export const couponService = {
  loadCoupons: async (): Promise<Coupon[]> => {
    if (isFirebaseConfigured && db) {
      try {
        const querySnapshot = await getDocs(collection(db, 'coupons'));
        const fbCoupons: Coupon[] = [];
        querySnapshot.forEach((doc) => {
          fbCoupons.push(doc.data() as Coupon);
        });
        if (fbCoupons.length > 0) return fbCoupons;
      } catch (err) {}
    }
    return getLocalData('mc_coupons', DEFAULT_COUPONS);
  },

  addCoupon: async (coupon: Coupon): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'coupons', coupon.code.toUpperCase()), coupon);
    }
    const current = getLocalData('mc_coupons', DEFAULT_COUPONS);
    const existingIdx = current.findIndex(c => c.code.toUpperCase() === coupon.code.toUpperCase());
    if (existingIdx > -1) {
      current[existingIdx] = coupon;
    } else {
      current.push(coupon);
    }
    setLocalData('mc_coupons', current);
  },

  deleteCoupon: async (code: string): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'coupons', code.toUpperCase()));
    }
    const current: Coupon[] = getLocalData('mc_coupons', DEFAULT_COUPONS);
    setLocalData('mc_coupons', current.filter(c => c.code.toUpperCase() !== code.toUpperCase()));
  }
};

// --- ORDERS DATABASE SERVICE ---
export const orderService = {
  loadOrders: async (email?: string): Promise<Order[]> => {
    if (isFirebaseConfigured && db) {
      try {
        let q;
        if (email) {
          q = query(collection(db, 'orders'), where('email', '==', email));
        } else {
          q = collection(db, 'orders');
        }
        const querySnapshot = await getDocs(q);
        const fbOrders: Order[] = [];
        querySnapshot.forEach((doc) => {
          fbOrders.push({ id: doc.id, ...(doc.data() as any) } as Order);
        });
        if (fbOrders.length > 0) return fbOrders;
      } catch (err) {}
    }
    const allOrders: Order[] = getLocalData('libas_boutique_orders', []);
    if (email) {
      return allOrders.filter(o => o.email.toLowerCase() === email.toLowerCase());
    }
    return allOrders;
  },

  placeOrder: async (order: Order): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'orders', order.id), order);
    }
    const current = getLocalData('libas_boutique_orders', []);
    setLocalData('libas_boutique_orders', [order, ...current]);
  },

  updateOrderStatus: async (orderId: string, status: 'Pending' | 'Shipped' | 'Delivered'): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'orders', orderId), { status });
    }
    const current: Order[] = getLocalData('libas_boutique_orders', []);
    const idx = current.findIndex(o => o.id === orderId);
    if (idx > -1) {
      current[idx].status = status;
      setLocalData('libas_boutique_orders', current);
    }
  },

  deleteOrder: async (orderId: string): Promise<void> => {
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'orders', orderId));
    }
    const current: Order[] = getLocalData('libas_boutique_orders', []);
    setLocalData('libas_boutique_orders', current.filter(o => o.id !== orderId));
  }
};
