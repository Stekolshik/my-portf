#  Movie App

##  Description
The goal of the project is to create a service for tracking watched movies and discovering new ones.  
During development it turned out that the original TMDB API has limitations (paginated output, no flexible multi-sorting) that blocked the planned functionality.  
To work around these limitations, the operating principle was changed: instead of talking to the API directly, the service builds its own movie array in a local cache. This makes it possible to manage the lists, sort and filter them freely, without the limits of the external API.

##  Implementation details
- The project is built to a strict design mockup.  
- **Request proxying** is used to reach the TMDb API.  
- For the demo, movies are loaded per genre (up to 500 per genre).  
- In total, an array of several thousand unique movies is built.  
- Data is stored in **localStorage** with chunk support to work around the browser limit.  
- The user can:
  - sort the list by criteria: rating, release year, genre and other parameters.
  - filter the lists without API limitations.
  - set personal ratings that are saved locally in the cache and synced with the server through the backend.
  - on first visit, a unique key (user ID) can be generated. This key is used as the account identifier and is stored on the server along with the user's ratings.
    Thanks to this, the data can be restored on the next login or on another device.

##  Demo limitations
Within the demo it is not possible to export the entire TMDb catalog (tens of thousands of movies).  
However, for portfolio purposes a couple of thousand objects are enough to show filters, sorting and personal ratings. In the demo version the data is stored in the browser's local cache.
In a full-scale project, a dedicated server would be used to store and refresh the whole movie array.

##  Technologies
- **Next.js + React** - the client side of the application.
- **TMDb API via proxy** - API key protection and request control. 
- **Render** - project deployment.  

##  Demo
[View demo](https://my-portfolio-rl1h.onrender.com)
It takes a few seconds to start the application and the server.
Then you need to press the cache download button. The process takes a couple of minutes. There is also a button to delete the cache.

<img width="1844" height="925" alt="image" src="https://github.com/user-attachments/assets/acf4bd10-81e8-4a9e-8a92-564d3271785d" />
<img width="1854" height="925" alt="image" src="https://github.com/user-attachments/assets/deca0a5b-b1c8-4ba4-af94-8b93a18d07c6" />


##  Installation and run
```bash
npm install
npm run dev
```
