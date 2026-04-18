import React from 'react'
import { Link } from 'react-router-dom'
import footerDarklogo from '../../public/assets/images/tech-with-rathan-blue.svg'
const Footer = () => { 
  return (
    <>
    <hr />
    <footer className="pt-5">
        <div className="container">
            {/* Row START */}
            <div className="row g-4">
                {/* Widget 1 START */}
                <div className="col-lg-3 mt-3">
                    {/* logo */}
                    <Link className="me-0" to="/">
                        <img className="dark-mode-item h-90px" src={footerDarklogo} alt="logo" />
                    </Link>
                    <p className="my-3">At Tech With Rathan, we don't just teach you skills, we help you prove them. Our hands-on programs empower even freshers to gain practical experience, build real projects, and earn a unique "pre-experience" letter, showcasing your abilities to potential employers.</p>
                    {/* Social media icon */}
                    <ul className="list-inline mb-0 mt-3">
                        <li className="list-inline-item"> <a className="btn btn-white btn-sm shadow px-2 text-facebook" target='blank' href="https://www.facebook.com/rathan.kumar492"><i className="fab fa-fw fa-facebook-f" /></a> </li>
                        <li className="list-inline-item"> <a className="btn btn-white btn-sm shadow px-2 text-instagram" target='blank' href="https://www.instagram.com/beyond_rathan/"><i className="fab fa-fw fa-instagram" /></a> </li>
                        <li className="list-inline-item"> <a className="btn btn-white btn-sm shadow px-2 text-twitter" target='blank' href="https://github.com/dev-rathankumar/"><i className="fab fa-fw fa-github" /></a> </li>
                        <li className="list-inline-item"> <a className="btn btn-white btn-sm shadow px-2 text-linkedin" target='blank' href="https://www.linkedin.com/in/rathan-kumar492/"><i className="fab fa-fw fa-linkedin-in" /></a> </li>
                        <li className="list-inline-item"> <a className="btn btn-white btn-sm shadow px-2 text-youtube" target='blank' href="https://www.youtube.com/@rathankumar"><i className="fab fa-fw fa-youtube" /></a> </li>
                    </ul>
                </div>
                {/* Widget 1 END */}
                {/* Widget 2 START */}
                <div className="col-lg-6">
                    <div className="row g-4">
                        {/* Link block */}
                        <div className="col-12 col-md-6 pe-lg-0 ps-lg-4">
                            <h5 className="mb-2 mb-md-4">Useful Links</h5>
                            <ul className="nav flex-column">
                                <li className="nav-item"><Link to={'/terms-and-conditions'} className="nav-link">Terms & Conditions</Link></li>
                                <li className="nav-item"><Link to={'/courses'} className="nav-link">Courses</Link></li>
                                <li className="nav-item"><Link to={'/privacy-policy'} className="nav-link">Privacy Policy</Link></li>
                                <li className="nav-item"><Link to={'/cancellation-refund-policy'} className="nav-link">Cancellation & Refund Policy</Link></li>
                                <li className="nav-item"><Link to={'/contact'} className="nav-link">Contact Us</Link></li>
                            </ul>
                        </div>
                        {/* Link block */}
                        <div className="col-12 col-md-6 ps-lg-0">
                            <h5 className="mb-2 mb-md-4">Best-Selling Courses</h5>
                            <ul className="nav flex-column">
                                <li className="nav-item"><Link to={`/courses/python-django-ecommerce-advanced-django-web-application-from-basics`} className="nav-link">Advanced E-commerce</Link></li>
                                <li className="nav-item"><Link to={`/courses/django-in-real-life-build-complex-restaurant-platform`} className="nav-link" href="#">Multi-Vendor Marketplace</Link></li>
                                <li className="nav-item"><Link to={`/courses/build-3-practical-python-django-projects-a-complete-blog-application`} className="nav-link" href="#">Blog Application</Link></li>
                                <li className="nav-item"><Link to={`/courses/automate-the-boring-stuff-with-python-django`} className="nav-link" href="#">Automate the Boring Stuff</Link></li>
                            </ul>
                        </div>
                        {/* Link block */}
                    </div>
                </div>
                {/* Widget 2 END */}
                {/* Widget 3 START */}
                <div className="col-lg-3">
                    <h5 className="mb-2 mb-md-4">Contact</h5>
                    {/* Time */}
                    <p className="mb-2"><span className="h6 fw-light text-align-start">38, 102, Landmark Karunya <br />S-20, Navi Mumbai – 400709, <br />Maharashtra, India.</span></p>
                    <p className="mb-0 fw-light">Email:<span className="h6 fw-light ms-2">support@techwithrathan.com</span></p>
                    
                </div>
                {/* Widget 3 END */}
            </div>{/* Row END */}
            {/* Divider */}
            <hr className="mt-4 mb-0" />
            {/* Bottom footer */}
            <div className="py-3">
                <div className="container px-0">
                    <div className="d-lg-flex justify-content-between align-items-center py-3 text-center text-md-left">
                        {/* copyright text */}
                        <div className="text-body text-primary-hover">Copyright © {new Date().getFullYear()}  -  Rathan Kumar</div>
                        {/* copyright links*/}
                        <div className="justify-content-center mt-3 mt-lg-0">
                            <ul className="nav list-inline justify-content-center mb-0">
                                
                                <li className="list-inline-item"><Link to={'/terms-and-conditions'} className="nav-link">Terms of use</Link></li>
                                <li className="list-inline-item"><Link to={'/privacy-policy'} className="nav-link pe-0">Privacy policy</Link></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </footer>

    </>
  )
}

export default Footer