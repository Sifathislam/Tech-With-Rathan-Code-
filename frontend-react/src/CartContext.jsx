import { createContext, useContext, useState, useEffect } from "react";


const CartContext = createContext();
export const CartProvider = ({children}) => {
    const [cartItemsCount, setCartItemsCount] = useState(() => {
        const savedCount = localStorage.getItem('cartItemsCount');
        return savedCount? parseInt(savedCount, 10) : 0;
    });
    useEffect(() => {
        localStorage.setItem('cartItemsCount', cartItemsCount.toString());
    }, [cartItemsCount]);

    return (
        <CartContext.Provider value={{cartItemsCount, setCartItemsCount}}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => useContext(CartContext);