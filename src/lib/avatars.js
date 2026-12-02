const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

// Built-in SDL avatars — 4 male and 4 female characters users can pick instead of
// uploading a photo. The chosen picture is also saved to the user's profile_picture
// so it shows up everywhere (referrals, admin, partner) with no extra lookup.
// The artwork ships in public/images/ (BASE_URL keeps it correct on GitHub Pages
// and inside the APK); the old media.db.com URLs are dead and 404.
const img = (name) => `${import.meta.env.BASE_URL}images/${name}`;

export const AVATARS = [
  {
    id: "male_1",
    gender: "male",
    label: "Arjun",
    url: img("male_1.jpg"),
  },
  {
    id: "male_2",
    gender: "male",
    label: "Rohan",
    url: img("male_2.jpg"),
  },
  {
    id: "male_3",
    gender: "male",
    label: "Kabir",
    url: img("male_3.jpg"),
  },
  {
    id: "male_4",
    gender: "male",
    label: "Vikram",
    url: img("male_4.jpg"),
  },
  {
    id: "female_1",
    gender: "female",
    label: "Priya",
    url: img("female_1.jpg"),
  },
  {
    id: "female_2",
    gender: "female",
    label: "Ananya",
    url: img("female_2.jpg"),
  },
  {
    id: "female_3",
    gender: "female",
    label: "Meera",
    url: img("female_3.jpg"),
  },
  {
    id: "female_4",
    gender: "female",
    label: "Kavya",
    url: img("female_4.jpg"),
  },
];

export function avatarUrl(id) {
  if (!id) return "";
  const found = AVATARS.find((a) => a.id === id);
  return found ? found.url : "";
}