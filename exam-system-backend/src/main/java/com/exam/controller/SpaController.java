package com.exam.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {
    @GetMapping({"/", "/student", "/student/login", "/student/exam", "/student/result",
            "/admin", "/admin/login", "/admin/dashboard", "/admin/students",
            "/admin/questions", "/admin/scores", "/admin/users", "/admin/audit"})
    public String forwardToSpa() {
        return "forward:/index.html";
    }
}
