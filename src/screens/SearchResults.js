import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Container,
  Grid,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Button,
  Chip,
  Paper,
  ButtonGroup
} from '@mui/material';
import { ArrowBack, Search as SearchIcon } from '@mui/icons-material';
import ProductCard from '../components/ProductCard';
import axios from 'axios';
import { Capacitor } from '@capacitor/core';

// Get API URL from environment variable or fallback based on platform
const getAPIUrl = () => {
  // First check if API_URL is set in environment variables
  if (process.env.REACT_APP_API_URL) {
    return process.env.REACT_APP_API_URL;
  }
  
  if (Capacitor.getPlatform() === 'android') {
    return 'http://10.0.2.2:5000';
  }
  return 'http://localhost:5000';
};

const API_URL = getAPIUrl();

const SearchResults = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('default');
  
  // Get search query from URL params
  const searchParams = new URLSearchParams(location.search);
  const query = searchParams.get('q') || '';

  useEffect(() => {
    if (query.trim()) {
      fetchSearchResults();
    } else {
      setLoading(false);
      setProducts([]);
    }
  }, [query, sortBy]);

  const fetchSearchResults = async () => {
    try {
      setLoading(true);
      setError('');
      
      let url = `${API_URL}/api/products?search=${encodeURIComponent(query)}`;
      
      // Add sorting if specified
      if (sortBy !== 'default') {
        url += `&sort=${sortBy}`;
      }
      
      const response = await axios.get(url);
      const productsData = response.data.products || response.data || [];
      setProducts(Array.isArray(productsData) ? productsData : []);
      
    } catch (err) {
      console.error('Error fetching search results:', err);
      setError('Failed to search products. Please try again.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSortChange = (newSort) => {
    setSortBy(newSort);
  };

  const getSortedProducts = () => {
    let sorted = [...products];
    
    switch (sortBy) {
      case 'price_low':
        return sorted.sort((a, b) => a.price - b.price);
      case 'price_high':
        return sorted.sort((a, b) => b.price - a.price);
      case 'rating':
        return sorted.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'newest':
        return sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      default:
        return sorted;
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Searching for "{query}"...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(-1)}
          sx={{ mr: 2 }}
        >
          Back
        </Button>
        <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
        <Typography variant="h5" sx={{ flexGrow: 1 }}>
          Search Results for "{query}"
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {!query.trim() ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <SearchIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary">
            Enter a search term to find products
          </Typography>
        </Paper>
      ) : products.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <SearchIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No products found for "{query}"
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Try different keywords or check your spelling
          </Typography>
          <Button 
            variant="contained" 
            onClick={() => navigate('/')}
            sx={{ textTransform: 'none' }}
          >
            Browse All Products
          </Button>
        </Paper>
      ) : (
        <>
          {/* Results Info and Sort Options */}
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            mb: 3,
            flexWrap: 'wrap',
            gap: 2
          }}>
            <Box>
              <Typography variant="body1" color="text.secondary">
                Found {products.length} result{products.length !== 1 ? 's' : ''} for "{query}"
              </Typography>
            </Box>
            
            <ButtonGroup variant="outlined" size="small">
              <Button
                variant={sortBy === 'default' ? 'contained' : 'outlined'}
                onClick={() => handleSortChange('default')}
              >
                Relevance
              </Button>
              <Button
                variant={sortBy === 'price_low' ? 'contained' : 'outlined'}
                onClick={() => handleSortChange('price_low')}
              >
                Price: Low to High
              </Button>
              <Button
                variant={sortBy === 'price_high' ? 'contained' : 'outlined'}
                onClick={() => handleSortChange('price_high')}
              >
                Price: High to Low
              </Button>
              <Button
                variant={sortBy === 'rating' ? 'contained' : 'outlined'}
                onClick={() => handleSortChange('rating')}
              >
                Rating
              </Button>
            </ButtonGroup>
          </Box>

          {/* Search Results Grid */}
          <Grid container spacing={3}>
            {getSortedProducts().map((product) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={product.id || product._id}>
                <ProductCard product={product} />
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Container>
  );
};

export default SearchResults;