import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import logo from "@/assets/logo.png";

const Index = () => {
  return (
    <div className="auth-container">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center max-w-lg"
      >
        <div className="mx-auto w-64 h-64 mb-1 overflow-hidden rounded-2xl shadow-2xl border border-white/5">
          <img src={logo} alt="CREDILOCK Logo" className="w-full h-full object-contain" />
        </div>
        
        <p className="text-muted-foreground mb-10 max-w-md mx-auto">
          State-of-the-art secure verification and trust management system.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/login" className="btn-primary-gradient inline-flex items-center justify-center gap-2">
            Sign In <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 font-semibold text-foreground hover:bg-muted transition-colors"
          >
            Access Gateway
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default Index;
