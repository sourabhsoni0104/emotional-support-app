# Emotional Support App

A compassionate emotional support web application with Firebase backend integration.

## 🌟 Features

### User App (index.html)
- **Mood Tracker**: Daily mood check-in
- **Comfort Cards**: Flippable cards with encouraging messages
- **Emotional Dustbin**: Private venting space with optional sharing
- **Today's Goal**: Track personal goals and progress
- **From Me**: View assigned goals from supporter
- **Voice Notes**: Listen to encouraging voice messages

### Admin Panel (admin.html)
- Upload and manage voice notes
- Add and manage assigned goals
- View user responses and progress
- Track emotional dustbin entries

## 🔒 Setting Up Firebase Database Rules

**IMPORTANT: Do this right after creating your Firebase database!**

Since this is a personal app for just you two, we'll use simple open rules:

1. Go to Firebase Console → Realtime Database
2. Click the "Rules" tab at the top
3. Replace ALL the existing rules with this:

```json
{
  "rules": {
    "moods": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp", "date"]
    },
    "dustbin": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp"]
    },
    "goals": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp", "date"]
    },
    "assignedGoals": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp"]
    },
    "voiceNotes": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp"]
    },
    "cardMessages": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp"]
    },
    "settings": {
      ".read": true,
      ".write": true
    }
  }
}
```

4. Click "Publish"

**What these rules do:**
- Everyone can read and write to all sections
- Perfect for a personal app between two people
- Admin can view everything in the admin panel
- User can access all features without restrictions

**Note**: Keep your GitHub Pages URL private if you want to keep this between just you two.

## 🚀 Deployment to GitHub Pages

### Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Name your project (e.g., "emotional-support-app")
4. Follow the setup wizard
5. Once created, click on "Realtime Database" in the left menu
6. Click "Create Database"
7. Choose your location
8. Start in **"test mode"** for now (we'll secure it later)

### Step 2: Get Firebase Configuration

1. In Firebase Console, click the gear icon (⚙️) → "Project settings"
2. Scroll down to "Your apps"
3. Click the web icon (`</>`)
4. Register your app with a nickname
5. Copy the `firebaseConfig` object - it looks like this:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-app.firebaseapp.com",
  projectId: "your-app",
  storageBucket: "your-app.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:xxxxxxxxxxxxx",
  databaseURL: "https://your-app-default-rtdb.firebaseio.com"
};
```

### Step 3: Update Configuration Files

1. Open `index.html` in a text editor
2. Find this section (around line 570):
```javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    // ... etc
};
```
3. Replace with YOUR actual Firebase config
4. Save the file

5. Open `admin.html` in a text editor
6. Find the same section (around line 220)
7. Replace with YOUR actual Firebase config
8. Save the file

### Step 5: Set Up Firebase Database Rules

**CRITICAL STEP - Don't skip this!**

1. Go to Firebase Console → Realtime Database
2. Click the **"Rules"** tab (next to "Data")
3. You'll see something like:
```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```
4. **Delete everything** and replace with:
```json
{
  "rules": {
    "dustbin": {
      ".read": false,
      ".write": true,
      ".indexOn": ["timestamp"]
    },
    "goals": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp", "date"]
    },
    "assignedGoals": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp"]
    },
    "voiceNotes": {
      ".read": true,
      ".write": true,
      ".indexOn": ["timestamp"]
    }
  }
}
```
5. Click **"Publish"**
6. You should see "Rules published successfully"

### Step 6: Create GitHub Repository

1. Go to [GitHub](https://github.com)
2. Click the "+" icon → "New repository"
3. Name it: `emotional-support-app` (or any name you like)
4. Keep it **Public**
5. Don't initialize with README (we already have files)
6. Click "Create repository"

### Step 7: Upload Files to GitHub

**Option A: Using GitHub Web Interface (Easiest)**

1. On your new repository page, click "uploading an existing file"
2. Drag and drop these files:
   - `index.html`
   - `admin.html`
   - `README.md`
3. Scroll down and click "Commit changes"

**Option B: Using Git Command Line**

```bash
# Navigate to the folder with your files
cd /path/to/your/files

# Initialize git
git init

# Add all files
git add index.html admin.html README.md

# Commit
git commit -m "Initial commit"

# Add remote (replace YOUR-USERNAME and YOUR-REPO)
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### Step 8: Enable GitHub Pages

1. On your repository page, click "Settings" (top menu)
2. Click "Pages" in the left sidebar
3. Under "Source", select:
   - **Branch**: `main`
   - **Folder**: `/ (root)`
4. Click "Save"
5. Wait 1-2 minutes
6. Your site will be live at: `https://YOUR-USERNAME.github.io/YOUR-REPO/`

### Step 9: Access Your Apps

**User App (for her):**
```
https://YOUR-USERNAME.github.io/YOUR-REPO/
```
or
```
https://YOUR-USERNAME.github.io/YOUR-REPO/index.html
```

**Admin Panel (for you):**
```
https://YOUR-USERNAME.github.io/YOUR-REPO/admin.html
```

🔐 **Important**: Bookmark the admin panel URL and keep it private!

## 📱 Using the Apps

### For Her (User App)
1. Open the main URL
2. Check mood daily
3. Vent in emotional dustbin
4. Set and track goals
5. Listen to voice notes from you

### For You (Admin Panel)
1. Open the `/admin.html` URL
2. Upload voice notes with encouraging messages
3. Add goals you want her to try
4. View her responses and progress

## 🔄 Updating Content

To add or change content:

1. Go to your GitHub repository
2. Click on the file you want to edit
3. Click the pencil icon (✏️) to edit
4. Make changes
5. Scroll down and click "Commit changes"
6. Changes will be live in 1-2 minutes

## 💡 Tips

- **Bookmark both URLs**: Main app for her, admin for you
- **Mobile-friendly**: Works great on phones
- **Dark mode**: Automatically adapts to device settings
- **Private data**: Her responses are only visible in your admin panel
- **Persistent**: All data saved in Firebase forever

## ⚠️ Important Notes

- Keep your Firebase config secure (though it's safe for public websites)
- The admin panel URL should be kept private
- Consider enabling Firebase Authentication for production use
- Test everything in your browser's incognito mode to simulate a fresh user

## 🆘 Troubleshooting

**If nothing loads:**
- Check browser console for errors (F12)
- Verify Firebase config is correct in BOTH files
- Make sure Firebase Realtime Database is created and in test mode

**If admin panel doesn't work:**
- Make sure you're accessing `/admin.html` at the end of the URL
- Check that Firebase rules allow writes

**If data doesn't save:**
- Check Firebase Console → Realtime Database to see if data appears
- Verify database rules are set correctly

## 📞 Support

If you need help:
1. Check browser console (F12) for error messages
2. Verify Firebase configuration
3. Check Firebase Console for database activity

---

Made with 💚 for emotional support
