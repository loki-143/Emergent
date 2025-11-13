from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Query
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Tool(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    logo_url: Optional[str] = None
    description: str
    category: str
    pricing_model: str
    rating: float
    reviews: int = 0
    key_features: List[str] = []
    link_url: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str

class Prompt(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    category: str
    created_by_user_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Post(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    user_id: str
    user_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserFavourite(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    item_id: str
    item_type: str  # 'tool' or 'prompt'
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Request/Response Models
class SessionRequest(BaseModel):
    session_id: str

class PostCreate(BaseModel):
    title: str
    content: str

class FavouriteRequest(BaseModel):
    item_id: str

# Auth Helper
async def get_current_user(request: Request) -> Optional[User]:
    # Check cookie first
    session_token = request.cookies.get('session_token')
    
    # Fallback to Authorization header
    if not session_token:
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            session_token = auth_header.replace('Bearer ', '')
    
    if not session_token:
        return None
    
    # Find session
    session = await db.user_sessions.find_one({
        'session_token': session_token,
        'expires_at': {'$gt': datetime.now(timezone.utc).isoformat()}
    })
    
    if not session:
        return None
    
    # Find user
    user_doc = await db.users.find_one({'id': session['user_id']}, {'_id': 0})
    if user_doc:
        if isinstance(user_doc.get('created_at'), str):
            user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
        return User(**user_doc)
    
    return None

# Auth Routes
@api_router.post('/auth/session')
async def create_session(session_req: SessionRequest, response: Response):
    try:
        # Call Emergent auth service
        async with httpx.AsyncClient() as client:
            auth_response = await client.get(
                'https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data',
                headers={'X-Session-ID': session_req.session_id}
            )
            auth_response.raise_for_status()
            user_data = auth_response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one({'email': user_data['email']}, {'_id': 0})
        
        if not existing_user:
            # Create new user
            new_user = User(
                email=user_data['email'],
                name=user_data['name'],
                picture=user_data.get('picture')
            )
            user_doc = new_user.model_dump()
            user_doc['created_at'] = user_doc['created_at'].isoformat()
            await db.users.insert_one(user_doc)
            user_id = new_user.id
        else:
            user_id = existing_user['id']
        
        # Create session
        session_token = user_data['session_token']
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        session = UserSession(
            user_id=user_id,
            session_token=session_token,
            expires_at=expires_at
        )
        session_doc = session.model_dump()
        session_doc['expires_at'] = session_doc['expires_at'].isoformat()
        session_doc['created_at'] = session_doc['created_at'].isoformat()
        await db.user_sessions.insert_one(session_doc)
        
        # Set cookie
        response.set_cookie(
            key='session_token',
            value=session_token,
            httponly=True,
            secure=True,
            samesite='none',
            path='/',
            max_age=7*24*60*60
        )
        
        return {'success': True, 'user_id': user_id}
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@api_router.get('/auth/me', response_model=User)
async def get_me(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Not authenticated')
    return user

@api_router.post('/auth/logout')
async def logout(request: Request, response: Response):
    session_token = request.cookies.get('session_token')
    if session_token:
        await db.user_sessions.delete_one({'session_token': session_token})
    response.delete_cookie('session_token', path='/')
    return {'success': True}

# Tools Routes
@api_router.get('/tools', response_model=List[Tool])
async def get_tools(
    category: Optional[str] = None,
    pricing: Optional[str] = None,
    min_rating: Optional[float] = None,
    search: Optional[str] = None
):
    query = {}
    if category:
        query['category'] = category
    if pricing:
        query['pricing_model'] = pricing
    if min_rating:
        query['rating'] = {'$gte': min_rating}
    if search:
        query['$or'] = [
            {'name': {'$regex': search, '$options': 'i'}},
            {'description': {'$regex': search, '$options': 'i'}}
        ]
    
    tools = await db.tools.find(query, {'_id': 0}).sort('rating', -1).to_list(1000)
    for tool in tools:
        if isinstance(tool.get('created_at'), str):
            tool['created_at'] = datetime.fromisoformat(tool['created_at'])
    return tools

@api_router.get('/tools/{tool_id}', response_model=Tool)
async def get_tool(tool_id: str):
    tool = await db.tools.find_one({'id': tool_id}, {'_id': 0})
    if not tool:
        raise HTTPException(status_code=404, detail='Tool not found')
    if isinstance(tool.get('created_at'), str):
        tool['created_at'] = datetime.fromisoformat(tool['created_at'])
    return tool

# Categories Routes
@api_router.get('/categories', response_model=List[Category])
async def get_categories():
    categories = await db.categories.find({}, {'_id': 0}).to_list(100)
    return categories

# Prompts Routes
@api_router.get('/prompts', response_model=List[Prompt])
async def get_prompts(category: Optional[str] = None):
    query = {}
    if category:
        query['category'] = category
    prompts = await db.prompts.find(query, {'_id': 0}).to_list(1000)
    for prompt in prompts:
        if isinstance(prompt.get('created_at'), str):
            prompt['created_at'] = datetime.fromisoformat(prompt['created_at'])
    return prompts

@api_router.post('/prompts', response_model=Prompt)
async def create_prompt(prompt: Prompt, request: Request):
    user = await get_current_user(request)
    if user:
        prompt.created_by_user_id = user.id
    
    prompt_doc = prompt.model_dump()
    prompt_doc['created_at'] = prompt_doc['created_at'].isoformat()
    await db.prompts.insert_one(prompt_doc)
    return prompt

# Posts Routes
@api_router.get('/posts', response_model=List[Post])
async def get_posts():
    posts = await db.posts.find({}, {'_id': 0}).sort('created_at', -1).to_list(100)
    for post in posts:
        if isinstance(post.get('created_at'), str):
            post['created_at'] = datetime.fromisoformat(post['created_at'])
    return posts

@api_router.post('/posts', response_model=Post)
async def create_post(post_data: PostCreate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    post = Post(
        title=post_data.title,
        content=post_data.content,
        user_id=user.id,
        user_name=user.name
    )
    post_doc = post.model_dump()
    post_doc['created_at'] = post_doc['created_at'].isoformat()
    await db.posts.insert_one(post_doc)
    return post

# Favourites Routes
@api_router.get('/favourites/tools')
async def get_favourite_tools(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    favourites = await db.user_favourites.find({
        'user_id': user.id,
        'item_type': 'tool'
    }, {'_id': 0}).to_list(1000)
    
    tool_ids = [f['item_id'] for f in favourites]
    tools = await db.tools.find({'id': {'$in': tool_ids}}, {'_id': 0}).to_list(1000)
    for tool in tools:
        if isinstance(tool.get('created_at'), str):
            tool['created_at'] = datetime.fromisoformat(tool['created_at'])
    return tools

@api_router.post('/favourites/tools')
async def add_favourite_tool(fav: FavouriteRequest, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    # Check if already exists
    existing = await db.user_favourites.find_one({
        'user_id': user.id,
        'item_id': fav.item_id,
        'item_type': 'tool'
    })
    
    if existing:
        return {'success': True, 'message': 'Already in favourites'}
    
    favourite = UserFavourite(
        user_id=user.id,
        item_id=fav.item_id,
        item_type='tool'
    )
    fav_doc = favourite.model_dump()
    fav_doc['created_at'] = fav_doc['created_at'].isoformat()
    await db.user_favourites.insert_one(fav_doc)
    return {'success': True}

@api_router.delete('/favourites/tools/{tool_id}')
async def remove_favourite_tool(tool_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    await db.user_favourites.delete_one({
        'user_id': user.id,
        'item_id': tool_id,
        'item_type': 'tool'
    })
    return {'success': True}

@api_router.get('/favourites/prompts')
async def get_favourite_prompts(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    favourites = await db.user_favourites.find({
        'user_id': user.id,
        'item_type': 'prompt'
    }, {'_id': 0}).to_list(1000)
    
    prompt_ids = [f['item_id'] for f in favourites]
    prompts = await db.prompts.find({'id': {'$in': prompt_ids}}, {'_id': 0}).to_list(1000)
    for prompt in prompts:
        if isinstance(prompt.get('created_at'), str):
            prompt['created_at'] = datetime.fromisoformat(prompt['created_at'])
    return prompts

@api_router.post('/favourites/prompts')
async def add_favourite_prompt(fav: FavouriteRequest, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    existing = await db.user_favourites.find_one({
        'user_id': user.id,
        'item_id': fav.item_id,
        'item_type': 'prompt'
    })
    
    if existing:
        return {'success': True, 'message': 'Already in favourites'}
    
    favourite = UserFavourite(
        user_id=user.id,
        item_id=fav.item_id,
        item_type='prompt'
    )
    fav_doc = favourite.model_dump()
    fav_doc['created_at'] = fav_doc['created_at'].isoformat()
    await db.user_favourites.insert_one(fav_doc)
    return {'success': True}

@api_router.delete('/favourites/prompts/{prompt_id}')
async def remove_favourite_prompt(prompt_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail='Authentication required')
    
    await db.user_favourites.delete_one({
        'user_id': user.id,
        'item_id': prompt_id,
        'item_type': 'prompt'
    })
    return {'success': True}

# Seed Data Route
@api_router.post('/seed')
async def seed_data():
    # Check if data already exists
    existing_tools = await db.tools.count_documents({})
    if existing_tools > 0:
        return {'message': 'Data already seeded'}
    
    # Categories
    categories_data = [
        {'id': 'cat-1', 'name': 'Coding Tools', 'description': 'AI-powered coding assistants and development tools'},
        {'id': 'cat-2', 'name': 'Art & Design', 'description': 'Creative AI tools for art generation and design'},
        {'id': 'cat-3', 'name': 'Writing', 'description': 'AI writing assistants and content creation tools'},
        {'id': 'cat-4', 'name': 'Productivity', 'description': 'Tools to boost your productivity and workflow'},
        {'id': 'cat-5', 'name': 'Video & Audio', 'description': 'AI tools for video and audio editing'},
        {'id': 'cat-6', 'name': 'Data & Analytics', 'description': 'AI-powered data analysis and visualization tools'}
    ]
    await db.categories.insert_many(categories_data)
    
    # Tools
    tools_data = [
        {
            'id': 'tool-1',
            'name': 'GitHub Copilot',
            'logo_url': 'https://avatars.githubusercontent.com/u/44036562?s=200&v=4',
            'description': 'AI pair programmer that helps you write code faster. Suggests whole lines or entire functions right inside your editor.',
            'category': 'Coding Tools',
            'pricing_model': 'Subscription',
            'rating': 4.8,
            'reviews': 2500,
            'key_features': ['Code completion', 'Multi-language support', 'Context-aware suggestions', 'IDE integration'],
            'link_url': 'https://github.com/features/copilot',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-2',
            'name': 'Midjourney',
            'logo_url': 'https://cdn.prod.website-files.com/6257adef93867e50d84d30e2/636e0a6ca814282eca7172c6_icon_clyde_white_RGB.svg',
            'description': 'AI art generator that creates stunning images from text prompts. Perfect for artists, designers, and creators.',
            'category': 'Art & Design',
            'pricing_model': 'Subscription',
            'rating': 4.9,
            'reviews': 5000,
            'key_features': ['Text-to-image generation', 'High-quality outputs', 'Style variations', 'Community gallery'],
            'link_url': 'https://www.midjourney.com',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-3',
            'name': 'ChatGPT',
            'logo_url': 'https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg',
            'description': 'Advanced conversational AI that helps with writing, coding, analysis, and more. Your AI assistant for any task.',
            'category': 'Writing',
            'pricing_model': 'Freemium',
            'rating': 4.7,
            'reviews': 10000,
            'key_features': ['Natural conversations', 'Code generation', 'Writing assistance', 'Problem solving'],
            'link_url': 'https://chat.openai.com',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-4',
            'name': 'Notion AI',
            'logo_url': 'https://upload.wikimedia.org/wikipedia/commons/4/45/Notion_app_logo.png',
            'description': 'AI-powered workspace that helps you write, plan, and get organized. Integrated directly into Notion.',
            'category': 'Productivity',
            'pricing_model': 'Freemium',
            'rating': 4.6,
            'reviews': 3200,
            'key_features': ['Smart writing', 'Auto-summarization', 'Task automation', 'Knowledge base'],
            'link_url': 'https://www.notion.so/product/ai',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-5',
            'name': 'Runway',
            'logo_url': 'https://assets-global.website-files.com/6502b6e7a38ce5e6e0e84106/6502b6e7a38ce5e6e0e84b7a_favicon.svg',
            'description': 'AI-powered video editing platform. Create amazing videos with generative AI tools.',
            'category': 'Video & Audio',
            'pricing_model': 'Freemium',
            'rating': 4.5,
            'reviews': 1800,
            'key_features': ['Video generation', 'Background removal', 'Motion tracking', 'Real-time collaboration'],
            'link_url': 'https://runwayml.com',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-6',
            'name': 'Sourcegraph Cody',
            'logo_url': 'https://sourcegraph.com/.assets/img/sourcegraph-mark.svg',
            'description': 'AI code search, documentation, and codebase Q&A. Understands your entire codebase.',
            'category': 'Coding Tools',
            'pricing_model': 'Free',
            'rating': 4.6,
            'reviews': 800,
            'key_features': ['Natural language Q&A', 'Code documentation', 'Smart search', 'Context-aware'],
            'link_url': 'https://sourcegraph.com/cody',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-7',
            'name': 'DALL-E',
            'logo_url': 'https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg',
            'description': 'Create realistic images from text descriptions. Powered by OpenAI.',
            'category': 'Art & Design',
            'pricing_model': 'Paid',
            'rating': 4.7,
            'reviews': 4200,
            'key_features': ['Text-to-image', 'Image editing', 'Variations', 'High resolution'],
            'link_url': 'https://openai.com/dall-e',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-8',
            'name': 'Grammarly',
            'logo_url': 'https://static.grammarly.com/assets/files/d63ba17a89e49d0d95ef05c84bfef0a4/grammarly_app_icon.svg',
            'description': 'AI writing assistant that helps you write clear, mistake-free content.',
            'category': 'Writing',
            'pricing_model': 'Freemium',
            'rating': 4.8,
            'reviews': 6500,
            'key_features': ['Grammar checking', 'Tone detection', 'Plagiarism detection', 'Style suggestions'],
            'link_url': 'https://www.grammarly.com',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-9',
            'name': 'Tableau',
            'logo_url': 'https://logos-world.net/wp-content/uploads/2021/10/Tableau-Logo.png',
            'description': 'AI-powered data visualization and analytics platform.',
            'category': 'Data & Analytics',
            'pricing_model': 'Subscription',
            'rating': 4.5,
            'reviews': 2100,
            'key_features': ['Data visualization', 'AI insights', 'Dashboards', 'Real-time analytics'],
            'link_url': 'https://www.tableau.com',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'tool-10',
            'name': 'Jasper',
            'logo_url': 'https://www.jasper.ai/hubfs/Jasper_May2023/Images/Jasper_Icon_Logo_Purple_SolidBG_Preferred.svg',
            'description': 'AI content creation platform for marketing teams.',
            'category': 'Writing',
            'pricing_model': 'Subscription',
            'rating': 4.6,
            'reviews': 3800,
            'key_features': ['Content generation', 'SEO optimization', 'Brand voice', 'Templates'],
            'link_url': 'https://www.jasper.ai',
            'created_at': datetime.now(timezone.utc).isoformat()
        }
    ]
    await db.tools.insert_many(tools_data)
    
    # Prompts
    prompts_data = [
        {
            'id': 'prompt-1',
            'title': 'Professional Logo Design',
            'description': 'Create a modern, minimalist logo for [company name] that specializes in [industry]. Use [color palette] and ensure it works well in both color and black & white.',
            'category': 'Art & Design',
            'created_by_user_id': None,
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'prompt-2',
            'title': 'Code Review Helper',
            'description': 'Review the following code for best practices, potential bugs, and performance improvements. Provide specific suggestions with examples: [paste your code here]',
            'category': 'Coding Tools',
            'created_by_user_id': None,
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'prompt-3',
            'title': 'Blog Post Outline',
            'description': 'Create a detailed outline for a blog post about [topic]. Include: catchy headline, introduction hook, 5-7 main points with subpoints, conclusion, and call-to-action.',
            'category': 'Writing',
            'created_by_user_id': None,
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'prompt-4',
            'title': 'Social Media Caption',
            'description': 'Write an engaging social media caption for [platform] about [topic]. Include relevant hashtags, keep it under [character count], and maintain a [tone] voice.',
            'category': 'Writing',
            'created_by_user_id': None,
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'prompt-5',
            'title': 'Fantasy Character Portrait',
            'description': 'Generate a detailed portrait of a [race/species] [class/profession] character with [physical features], wearing [outfit description], in [art style], dramatic lighting, high quality',
            'category': 'Art & Design',
            'created_by_user_id': None,
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'prompt-6',
            'title': 'Data Analysis Report',
            'description': 'Analyze the following dataset and provide insights on: key trends, patterns, anomalies, and actionable recommendations. Use visualizations where appropriate: [paste data or description]',
            'category': 'Data & Analytics',
            'created_by_user_id': None,
            'created_at': datetime.now(timezone.utc).isoformat()
        }
    ]
    await db.prompts.insert_many(prompts_data)
    
    # Sample Posts
    posts_data = [
        {
            'id': 'post-1',
            'title': 'Best AI Tools for Developers in 2025',
            'content': 'Just tested GitHub Copilot and Sourcegraph Cody side by side. Both are amazing but serve different purposes. Copilot is great for writing code, while Cody excels at understanding existing codebases.',
            'user_id': 'system',
            'user_name': 'Admin',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'post-2',
            'title': 'Midjourney vs DALL-E: My Experience',
            'content': 'After using both for my design projects, here\'s my take: Midjourney produces more artistic and stylized results, while DALL-E is better for realistic and specific requests. Both are incredible!',
            'user_id': 'system',
            'user_name': 'Admin',
            'created_at': datetime.now(timezone.utc).isoformat()
        },
        {
            'id': 'post-3',
            'title': 'Free AI Tools Worth Trying',
            'content': 'Don\'t sleep on free tiers! ChatGPT free version, Notion AI, and Runway all offer generous free plans. Great for experimenting before committing to subscriptions.',
            'user_id': 'system',
            'user_name': 'Admin',
            'created_at': datetime.now(timezone.utc).isoformat()
        }
    ]
    await db.posts.insert_many(posts_data)
    
    return {'message': 'Data seeded successfully'}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()