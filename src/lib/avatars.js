const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

// Built-in SDL avatars — 4 male and 4 female characters users can pick instead of
// uploading a photo. The chosen picture is also saved to the user's profile_picture
// so it shows up everywhere (referrals, admin, partner) with no extra lookup.
export const AVATARS = [
  {
    id: "male_1",
    gender: "male",
    label: "Arjun",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/09f1ac5391f1c2421fc3bdb5bb90c446_generated_image.png",
  },
  {
    id: "male_2",
    gender: "male",
    label: "Rohan",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/37f94f5d189a3c177228257bd703aa52_generated_image.png",
  },
  {
    id: "male_3",
    gender: "male",
    label: "Kabir",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/4bfa889236595b00708d8c18f3f82902_generated_image.png",
  },
  {
    id: "male_4",
    gender: "male",
    label: "Vikram",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/da7dabde9011a4392d7a063fb91def77_generated_image.png",
  },
  {
    id: "female_1",
    gender: "female",
    label: "Priya",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/248bbaefe2c238ce8e3f90b7b2231b3e_generated_image.png",
  },
  {
    id: "female_2",
    gender: "female",
    label: "Ananya",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/3286bfa6b62b0c69d7d9267d7d99c67a_generated_image.png",
  },
  {
    id: "female_3",
    gender: "female",
    label: "Meera",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/40200f60c1106594c57c2be1175d7e9f_generated_image.png",
  },
  {
    id: "female_4",
    gender: "female",
    label: "Kavya",
    url: "https://media.db.com/images/public/6a65ccde323b932e9e9dc990/78935baed301a882fb782674f665d00e_generated_image.png",
  },
];

export function avatarUrl(id) {
  if (!id) return "";
  const found = AVATARS.find((a) => a.id === id);
  return found ? found.url : "";
}