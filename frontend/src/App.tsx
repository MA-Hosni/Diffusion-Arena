import { useState, useEffect, useRef } from 'react'
import { SocketClient } from './socket.ts'
import { AppSidebar } from "./components/app-sidebar"
import ThemeToggle from "./components/theme-toggle"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./components/ui/breadcrumb"
import { Separator } from "./components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "./components/ui/sidebar"
import AI_Input_Search from "./components/kokonutui/ai-input-search"

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string; // Text for user, Image Data URL for AI
  isLoading?: boolean;
  timestamp: number;
}

interface Chat {
  id: string;
  title: string;
  messages: Message[];
}

export default function App() {
  const [chats, setChats] = useState<Chat[]>(() => {
    const saved = localStorage.getItem('sd-chats');
    return saved ? JSON.parse(saved) : [];
  });
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [view, setView] = useState<'chat' | 'library'>('chat');
  const [status, setStatus] = useState('Disconnected');
  const [clientId] = useState(() => 'client_' + Math.random().toString(36).substr(2, 9));
  const socketRef = useRef<any>(null);

  // Initialize socket
  useEffect(() => {
    const handleImage = (data: ArrayBuffer) => {
      // Convert ArrayBuffer to Base64
      const blob = new Blob([data], { type: 'image/png' });
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = reader.result as string;

        setChats(prev => {
          const newChats = [...prev];
          const chatIndex = newChats.findIndex(c => c.id === currentChatId);
          if (chatIndex !== -1) {
            const chat = newChats[chatIndex];
            // Find the last loading message
            const msgIndex = chat.messages.findIndex(m => m.role === 'ai' && m.isLoading);
            if (msgIndex !== -1) {
              chat.messages[msgIndex] = {
                ...chat.messages[msgIndex],
                content: base64data,
                isLoading: false
              };
            }
          }
          return newChats;
        });
        setStatus('Image Received');
      };
      reader.readAsDataURL(blob);
    };

    const handleStatus = (msg: string) => {
      setStatus(msg);
    };

    socketRef.current = new SocketClient('ws://localhost:8000/ws', handleImage, handleStatus);
    socketRef.current.connect(clientId);

    return () => {
      if (socketRef.current && socketRef.current.socket) {
        socketRef.current.socket.close();
      }
    };
  }, [clientId, currentChatId]); // Re-bind if currentChatId changes (though handleImage uses currentChatId from closure, wait. State in closure might be stale. Better to use functional update or ref for currentChatId)

  // Fix stale closure issue for currentChatId in socket callback
  const currentChatIdRef = useRef(currentChatId);
  useEffect(() => {
    currentChatIdRef.current = currentChatId;
  }, [currentChatId]);

  // Re-implement socket handler to use ref
  useEffect(() => {
    const handleImage = (data: ArrayBuffer) => {
      const blob = new Blob([data], { type: 'image/png' });
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = reader.result as string;

        setChats(prev => {
          const newChats = [...prev];
          const activeChatId = currentChatIdRef.current;
          if (!activeChatId) return prev;

          const chatIndex = newChats.findIndex(c => c.id === activeChatId);
          if (chatIndex !== -1) {
            const chat = { ...newChats[chatIndex] };
            chat.messages = [...chat.messages];
            // Find the last loading message
            // We search from end to find the most recent loading message
            let msgIndex = -1;
            for (let i = chat.messages.length - 1; i >= 0; i--) {
              if (chat.messages[i].role === 'ai' && chat.messages[i].isLoading) {
                msgIndex = i;
                break;
              }
            }

            if (msgIndex !== -1) {
              chat.messages[msgIndex] = {
                ...chat.messages[msgIndex],
                content: base64data,
                isLoading: false
              };
              newChats[chatIndex] = chat;
            }
          }
          return newChats;
        });
        setStatus('Image Received');
      };
      reader.readAsDataURL(blob);
    };

    const handleStatus = (msg: string) => {
      setStatus(msg);
    };

    if (socketRef.current) {
      socketRef.current.onMessage = handleImage;
      socketRef.current.onStatus = handleStatus;
    }
  }, []); // Only run once to set up handlers? No, socketRef might change.

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('sd-chats', JSON.stringify(chats));
  }, [chats]);

  const handleNewChat = () => {
    const newChat: Chat = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: []
    };
    setChats(prev => {
      // Filter out any existing empty chats
      const filtered = prev.filter(c => c.messages.length > 0);
      return [...filtered, newChat];
    });
    setCurrentChatId(newChat.id);
    setView('chat');
  };

  const handleLibrary = () => {
    setView('library');
  };

  const handleSelectChat = (id: string) => {
    // Clean up empty chats when switching, unless it's the one we're switching to (though that shouldn't happen if it's empty and we're clicking it from history, but good to be safe)
    setChats(prev => prev.filter(c => c.messages.length > 0 || c.id === id));
    setCurrentChatId(id);
    setView('chat');
  };

  const handleSend = (text: string) => {
    if (!currentChatId) {
      // Create new chat if none exists
      const newChat: Chat = {
        id: Date.now().toString(),
        title: text.slice(0, 20) + '...',
        messages: []
      };
      setChats(prev => [...prev, newChat]);
      setCurrentChatId(newChat.id);
      // We need to wait for state update or just use the new object
      // Let's use a helper to add message
      addMessageToChat(newChat.id, text);
    } else {
      addMessageToChat(currentChatId, text);
    }
  };

  const addMessageToChat = (chatId: string, text: string) => {
    setChats(prev => {
      const newChats = [...prev];
      const chatIndex = newChats.findIndex(c => c.id === chatId);
      if (chatIndex !== -1) {
        const chat = { ...newChats[chatIndex] };

        // Rename chat if it's the first message
        if (chat.messages.length === 0) {
          chat.title = text.length > 30 ? text.slice(0, 30) + '...' : text;
        }

        chat.messages = [
          ...chat.messages,
          { id: Date.now().toString(), role: 'user', content: text, timestamp: Date.now() },
          { id: (Date.now() + 1).toString(), role: 'ai', content: '', isLoading: true, timestamp: Date.now() }
        ];
        newChats[chatIndex] = chat;
      }
      return newChats;
    });

    setStatus('Sending prompt...');
    socketRef.current.sendPrompt(text);
  };

  // Ensure a chat exists on load if empty
  useEffect(() => {
    if (chats.length === 0) {
      handleNewChat();
    } else if (!currentChatId) {
      setCurrentChatId(chats[0].id);
    }
  }, []);

  const currentChat = chats.find(c => c.id === currentChatId);

  return (
    <SidebarProvider>
      <AppSidebar
        onNewChat={handleNewChat}
        onLibrary={handleLibrary}
        chats={chats}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
      />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">
                    Client ID: {clientId}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>{status}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
          <div className="flex items-center gap-2 px-4">
            <ThemeToggle />
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 p-4 pt-0 h-[calc(100vh-4rem)]">
          <div className="bg-muted/50 w-full flex-1 flex flex-col rounded-xl overflow-hidden relative">

            {view === 'chat' && currentChat && (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                  {currentChat.messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl p-4 ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-card border'}`}>
                        {msg.role === 'user' ? (
                          <p>{msg.content}</p>
                        ) : (
                          <div className="min-w-[200px] min-h-[200px] flex items-center justify-center">
                            {msg.isLoading ? (
                              <div className="flex flex-col items-center gap-2">
                                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-sm text-muted-foreground">Generating...</span>
                              </div>
                            ) : (
                              <img src={msg.content} alt="Generated" className="rounded-lg max-w-full h-auto" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-4 bg-background/80 backdrop-blur-sm border-t">
                  <AI_Input_Search onSubmit={handleSend} />
                </div>
              </>
            )}

            {view === 'library' && (
              <div className="p-6 overflow-y-auto h-full">
                <h2 className="text-2xl font-bold mb-6">Image Library</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {chats.flatMap(chat => chat.messages.filter(m => m.role === 'ai' && !m.isLoading && m.content)).map((msg) => (
                    <div key={msg.id} className="rounded-xl border overflow-hidden bg-card">
                      <img src={msg.content} alt="Library Item" className="w-full h-auto object-cover aspect-square" />
                      <div className="p-2 text-xs text-muted-foreground">
                        {new Date(msg.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
