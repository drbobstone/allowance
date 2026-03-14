import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getChildren, createInitialChildren, type Child } from '../lib/db';

export default function Dashboard() {
  const [children, setChildren] = useState<Child[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = getChildren((data) => {
      setChildren(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleCreateKids = async () => {
    await createInitialChildren();
  };

  if (loading) {
    return <div className="p-4">Loading dashboard...</div>;
  }

  return (
    <div className="p-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      
      {children.length === 0 ? (
        <div className="text-center p-6 bg-gray-50 rounded-lg">
          <p className="mb-4 text-gray-600">No children found in database.</p>
          <button 
            onClick={handleCreateKids}
            className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700"
          >
            Create Margot & Zoe
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {children.map(child => (
            <Link 
              key={child.id} 
              to={`/child/${child.id}`}
              className="block bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold capitalize">{child.name}</h2>
                <div className="text-2xl font-bold text-green-600">
                  ${child.balance.toFixed(2)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
